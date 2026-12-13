package com.finsar.application.auth;

import com.finsar.api.dto.AuthDtos.AuthResponse;
import com.finsar.api.dto.AuthDtos.AuthUserDto;
import com.finsar.api.dto.AuthDtos.LoginRequest;
import com.finsar.domain.security.AppUser;
import com.finsar.domain.security.RefreshToken;
import com.finsar.infrastructure.config.SecurityProperties;
import com.finsar.infrastructure.persistence.RefreshTokenRepository;
import com.finsar.infrastructure.persistence.UserRepository;
import com.finsar.infrastructure.security.JwtService;
import com.finsar.infrastructure.security.LoginRateLimiter;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class AuthService {

    public static final String REFRESH_COOKIE = "finsar_refresh";

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final SecurityProperties properties;
    private final LoginRateLimiter loginRateLimiter;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       JwtService jwtService,
                       SecurityProperties properties,
                       LoginRateLimiter loginRateLimiter) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.properties = properties;
        this.loginRateLimiter = loginRateLimiter;
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String clientKey, HttpServletResponse response) {
        String rateKey = clientKey + ":" + request.username();
        loginRateLimiter.check(rateKey);
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username(), request.password())
            );
        } catch (AuthenticationException exception) {
            loginRateLimiter.recordFailure(rateKey);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }
        loginRateLimiter.reset(rateKey);
        AppUser user = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));
        return issueTokens(user, response);
    }

    @Transactional
    public AuthResponse refresh(String refreshToken, HttpServletResponse response) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh cookie is missing");
        }
        Claims claims;
        try {
            claims = jwtService.parse(refreshToken);
        } catch (JwtException | IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token is invalid or expired");
        }
        if (!JwtService.TYPE_REFRESH.equals(claims.get(JwtService.CLAIM_TYPE, String.class))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token type is invalid");
        }
        RefreshToken stored = refreshTokenRepository.findByTokenHash(jwtService.tokenHash(refreshToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token was not issued"));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token is revoked or expired");
        }
        AppUser user = userRepository.findByUsername(claims.getSubject())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User no longer exists"));
        if (!user.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User is disabled");
        }
        stored.setRevoked(true);
        refreshTokenRepository.save(stored);
        return issueTokens(user, response);
    }

    @Transactional
    public void logout(String refreshToken, HttpServletResponse response) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            try {
                String hash = jwtService.tokenHash(refreshToken);
                refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
                    token.setRevoked(true);
                    refreshTokenRepository.save(token);
                });
            } catch (RuntimeException ignored) {
                // Clearing the cookie is still the correct outcome for an invalid token.
            }
        }
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private AuthResponse issueTokens(AppUser user, HttpServletResponse response) {
        String accessToken = jwtService.createAccessToken(user.getUsername(), user.getRole());
        String refreshToken = jwtService.createRefreshToken(user.getUsername(), user.getRole());
        refreshTokenRepository.save(new RefreshToken(
                user.getId(),
                jwtService.tokenHash(refreshToken),
                LocalDateTime.now().plusSeconds(properties.refreshTokenSeconds())
        ));

        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, refreshToken)
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(Duration.ofSeconds(properties.refreshTokenSeconds()))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return new AuthResponse(
                accessToken,
                "Bearer",
                properties.accessTokenSeconds(),
                new AuthUserDto(user.getId(), user.getUsername(), user.getDisplayName(), user.getRole().name(),
                        user.isReadOnly())
        );
    }
}
