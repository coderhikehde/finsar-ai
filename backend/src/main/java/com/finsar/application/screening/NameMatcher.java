package com.finsar.application.screening;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Deterministic name matching for sanctions/PEP screening.
 *
 * <p>Normalization handles honorifics, punctuation and common Indian
 * transliteration variants. The final score blends full-string Jaro-Winkler
 * with an order-insensitive token-set score, so reordered names and initials
 * are treated sensibly while a single wrong given name is penalized.</p>
 */
public final class NameMatcher {

    private static final Set<String> HONORIFICS = Set.of(
            "shri", "sri", "shree", "smt", "mr", "mrs", "ms", "dr", "prof", "md"
    );

    private static final Map<String, String> VARIANTS = new HashMap<>();

    static {
        for (String value : List.of("mohammed", "muhammad", "mohamed", "mohammad", "muhammed")) {
            VARIANTS.put(value, "muhammad");
        }
        for (String value : List.of("vishwanath", "viswanath", "vishwanathan")) {
            VARIANTS.put(value, "viswanath");
        }
        for (String value : List.of("lakshmi", "laxmi", "lakshmy")) {
            VARIANTS.put(value, "lakshmi");
        }
        for (String value : List.of("krishna", "krishnaa", "krishnah")) {
            VARIANTS.put(value, "krishna");
        }
        for (String value : List.of("subramanian", "subramaniam", "subramanyam")) {
            VARIANTS.put(value, "subramanian");
        }
        for (String value : List.of("srinivas", "srinivasa", "shrinivas")) {
            VARIANTS.put(value, "srinivas");
        }
    }

    private NameMatcher() {
    }

    public static String normalize(String name) {
        if (name == null) {
            return "";
        }
        String cleaned = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        List<String> tokens = new ArrayList<>();
        for (String token : cleaned.split(" ")) {
            if (token.isBlank() || HONORIFICS.contains(token)) {
                continue;
            }
            tokens.add(VARIANTS.getOrDefault(token, token));
        }
        return String.join(" ", tokens);
    }

    public static List<String> tokens(String name) {
        String normalized = normalize(name);
        return normalized.isBlank() ? List.of() : Arrays.asList(normalized.split(" "));
    }

    public static double score(String left, String right) {
        String a = normalize(left);
        String b = normalize(right);
        if (a.isEmpty() || b.isEmpty()) {
            return 0.0;
        }
        if (a.equals(b)) {
            return 1.0;
        }
        double full = jaroWinkler(a, b);
        double tokenSet = tokenSetScore(tokens(a), tokens(b));
        double blended = 0.3 * full + 0.7 * tokenSet;
        // Reordered names share the same token set; do not let word order
        // suppress an otherwise exact set match.
        return tokenSet >= 0.999 ? Math.max(0.95, blended) : clamp(blended);
    }

    public static double tokenSetScore(List<String> left, List<String> right) {
        if (left.isEmpty() || right.isEmpty()) {
            return 0.0;
        }
        List<String> smaller = left.size() <= right.size() ? left : right;
        List<String> larger = left.size() <= right.size() ? right : left;
        boolean[] used = new boolean[larger.size()];
        double total = 0.0;
        for (String token : smaller) {
            double best = 0.0;
            int bestIndex = -1;
            for (int i = 0; i < larger.size(); i++) {
                if (used[i]) {
                    continue;
                }
                double candidate = tokenSimilarity(token, larger.get(i));
                if (candidate > best) {
                    best = candidate;
                    bestIndex = i;
                }
            }
            if (bestIndex >= 0) {
                used[bestIndex] = true;
            }
            total += best;
        }
        double unmatchedPenalty = larger.size() - smaller.size();
        return clamp((total - Math.min(0.35 * unmatchedPenalty, 0.5)) / larger.size());
    }

    public static double tokenSimilarity(String left, String right) {
        if (left.equals(right)) {
            return 1.0;
        }
        if (left.length() == 1 && right.startsWith(left)) {
            return 0.95;
        }
        if (right.length() == 1 && left.startsWith(right)) {
            return 0.95;
        }
        double raw = jaroWinkler(left, right);
        return Math.pow(raw, 3.0) * 0.6;
    }

    public static double jaroWinkler(String left, String right) {
        double jaro = jaro(left, right);
        int prefix = 0;
        int max = Math.min(4, Math.min(left.length(), right.length()));
        while (prefix < max && left.charAt(prefix) == right.charAt(prefix)) {
            prefix++;
        }
        return clamp(jaro + prefix * 0.1 * (1.0 - jaro));
    }

    private static double jaro(String left, String right) {
        if (left.equals(right)) {
            return 1.0;
        }
        int a = left.length();
        int b = right.length();
        if (a == 0 || b == 0) {
            return 0.0;
        }
        int range = Math.max(a, b) / 2 - 1;
        range = Math.max(0, range);
        boolean[] leftMatched = new boolean[a];
        boolean[] rightMatched = new boolean[b];
        int matches = 0;

        for (int i = 0; i < a; i++) {
            int start = Math.max(0, i - range);
            int end = Math.min(i + range + 1, b);
            for (int j = start; j < end; j++) {
                if (!rightMatched[j] && left.charAt(i) == right.charAt(j)) {
                    leftMatched[i] = true;
                    rightMatched[j] = true;
                    matches++;
                    break;
                }
            }
        }
        if (matches == 0) {
            return 0.0;
        }
        int transpositions = 0;
        int k = 0;
        for (int i = 0; i < a; i++) {
            if (!leftMatched[i]) {
                continue;
            }
            while (!rightMatched[k]) {
                k++;
            }
            if (left.charAt(i) != right.charAt(k)) {
                transpositions++;
            }
            k++;
        }
        double m = matches;
        return (m / a + m / b + (m - transpositions / 2.0) / m) / 3.0;
    }

    public static Set<String> normalizedTokens(String name) {
        return tokens(name).stream().collect(Collectors.toCollection(HashSet::new));
    }

    private static double clamp(double value) {
        return Math.max(0.0, Math.min(1.0, value));
    }
}
