package com.ai.automation.selfhealing;

import org.openqa.selenium.By;
import org.openqa.selenium.NoSuchElementException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

public class SelfHealingLocator {

    private static final Logger logger =
            LoggerFactory.getLogger(SelfHealingLocator.class);

    private final WebDriver driver;
    private final LocatorRepository repository;

    public SelfHealingLocator(WebDriver driver) {
        this.driver = driver;
        this.repository = new LocatorRepository();
    }

    public SelfHealingLocator(WebDriver driver,
                              LocatorRepository repository) {
        this.driver = driver;
        this.repository = repository;
    }

    public WebElement find(String elementName) {
        List<By> strategies =
                repository.getStrategiesFor(elementName);

        if (strategies.isEmpty()) {
            throw new RuntimeException(
                    "No locator strategies registered for: "
                            + elementName);
        }

        for (int i = 0; i < strategies.size(); i++) {
            By locator = strategies.get(i);

            try {
                WebElement element = driver.findElement(locator);

                if (i > 0) {
                    logger.warn(
                            "SELF-HEALED: '{}' — primary locator "
                                    + "failed, recovered using strategy #{}: {}",
                            elementName, i + 1, locator);
                    HealingReport.record(elementName,
                            strategies.get(0), locator);
                } else {
                    logger.info("'{}' found using primary "
                            + "locator: {}", elementName, locator);
                }

                return element;

            } catch (NoSuchElementException e) {
                logger.debug("Strategy #{} failed for '{}': {}",
                        i + 1, elementName, locator);
            }
        }

        throw new NoSuchElementException(
                "All " + strategies.size()
                        + " locator strategies failed for: "
                        + elementName);
    }
}