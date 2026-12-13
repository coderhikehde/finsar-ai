package com.finsar.api.auth;

import com.finsar.api.dto.AuthDtos.AuthResponse;
import com.finsar.api.dto.AuthDtos.LoginRequest;
import com.finsar.application.auth.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request,
                              HttpServletRequest httpRequest,
                              HttpServletResponse httpResponse) {
        return authService.login(request, httpRequest.getRemoteAddr(), httpResponse);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(
            @CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse httpResponse) {
        return authService.refresh(refreshToken, httpResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse httpResponse) {
        authService.logout(refreshToken, httpResponse);
        return ResponseEntity.noContent().build();
    }
}
