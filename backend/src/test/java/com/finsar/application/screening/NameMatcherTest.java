package com.finsar.application.screening;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NameMatcherTest {

    private static final double THRESHOLD = 0.85;

    @Test
    void handlesTransliterationReorderingAndInitialsWhileRejectingNearMiss() {
        assertTrue(NameMatcher.score("Mohammed Ali Khan", "Muhammad Ali Khan") >= 0.95);
        assertTrue(NameMatcher.score("Shri Rajesh Kumar Sharma", "Sharma Rajesh Kumar") >= 0.90);
        assertTrue(NameMatcher.score("M. Kumar", "Mohan Kumar") >= THRESHOLD);
        assertTrue(NameMatcher.score("Anita Sharma", "Anil Sharma") < THRESHOLD);
    }

    @Test
    void reportsPrecisionAndRecallOnOneHundredLabeledPairs() {
        List<String> names = List.of(
                "Aarav Sharma", "Priya Nair", "Mohammed Ali Khan", "Lakshmi Iyer", "Srinivas Rao",
                "Vishwanath Menon", "Subramanian Pillai", "Rajesh Kumar", "Sunita Verma", "Anita Desai",
                "Mohan Kumar", "Fatima Sheikh", "David Miller", "Sarah Johnson", "Chen Wei",
                "Abdul Rahman", "Meera Kapoor", "Rohit Mehta", "Kavya Reddy", "Arjun Patel",
                "Nisha Gupta", "Vikram Singh", "Ayesha Khan", "Daniel Fernandes", "Ananya Bose",
                "Ravi Deshmukh", "Pooja Joshi", "Imran Qureshi", "Neha Kulkarni", "Sanjay Bhatt",
                "Maya Krishnan", "Omar Siddiqui", "Ritu Chawla", "Luis Pereira", "Grace Thomas",
                "Yusuf Ansari", "Shalini Agarwal", "Karan Malhotra", "Reema Chatterjee", "Aditya Naidu",
                "Sara Khan", "Michael Brown", "Divya Pillai", "Naveen Rao", "Farah Ali",
                "Ishaan Kapoor", "Tanvi Shah", "Harish Nambiar", "Zoya Ahmed", "Rohan Gupta"
        );

        List<LabeledPair> pairs = new ArrayList<>();
        for (int i = 0; i < names.size(); i++) {
            String base = names.get(i);
            String[] tokens = base.split(" ");
            String positive;
            if (i % 3 == 0) {
                positive = "Shri " + tokens[1] + " " + tokens[0];
            } else if (i % 3 == 1) {
                positive = tokens[0].charAt(0) + ". " + tokens[1];
            } else {
                positive = base.replace("Mohammed", "Muhammad").replace("Lakshmi", "Laxmi");
                if (positive.equals(base)) {
                    positive = "Dr " + tokens[1] + " " + tokens[0];
                }
            }
            pairs.add(new LabeledPair(base, positive, true));

            String other = names.get((i + 7) % names.size());
            String negative = other.split(" ")[0] + " " + tokens[1];
            pairs.add(new LabeledPair(base, negative, false));
        }

        int tp = 0, fp = 0, fn = 0, tn = 0;
        for (LabeledPair pair : pairs) {
            boolean predicted = NameMatcher.score(pair.left(), pair.right()) >= THRESHOLD;
            if (pair.match() && predicted) tp++;
            else if (!pair.match() && predicted) fp++;
            else if (pair.match()) fn++;
            else tn++;
        }
        double precision = tp + fp == 0 ? 0.0 : tp / (double) (tp + fp);
        double recall = tp + fn == 0 ? 0.0 : tp / (double) (tp + fn);
        double f1 = precision + recall == 0 ? 0.0 : 2 * precision * recall / (precision + recall);
        System.out.printf("SCREENING_EVAL pairs=%d precision=%.3f recall=%.3f f1=%.3f tp=%d fp=%d fn=%d tn=%d%n",
                pairs.size(), precision, recall, f1, tp, fp, fn, tn);

        assertTrue(recall >= 0.90, "recall=" + recall);
        assertTrue(precision >= 0.90, "precision=" + precision);
        assertEquals(100, pairs.size());
    }

    private record LabeledPair(String left, String right, boolean match) {
    }
}
