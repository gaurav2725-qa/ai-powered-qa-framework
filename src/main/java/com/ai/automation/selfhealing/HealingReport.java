package com.ai.automation.selfhealing;

import org.openqa.selenium.By;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class HealingReport {

    private static final Logger logger =
            LoggerFactory.getLogger(HealingReport.class);

    private static final List<HealingEvent> events =
            new ArrayList<>();

    public static void record(String elementName,
                              By failedLocator,
                              By healedLocator) {
        HealingEvent event = new HealingEvent(
                elementName, failedLocator, healedLocator,
                LocalDateTime.now());
        events.add(event);
    }

    public static void printSummary() {
        if (events.isEmpty()) {
            logger.info("No self-healing events occurred — "
                    + "all primary locators are stable.");
            return;
        }

        logger.warn("===== SELF-HEALING SUMMARY =====");
        logger.warn("{} element(s) required healing this run:",
                events.size());

        for (HealingEvent event : events) {
            logger.warn("  ⚠ '{}' — broken: {} → healed with: {}",
                    event.elementName, event.failedLocator,
                    event.healedLocator);
        }

        logger.warn("ACTION REQUIRED: Update primary locators "
                + "above before they break in production.");
    }

    private record HealingEvent(String elementName,
                                By failedLocator,
                                By healedLocator,
                                LocalDateTime timestamp) {}
}