package com.ai.automation.tests;

import com.ai.automation.config.ConfigManager;
import com.ai.automation.selfhealing.HealingReport;
import com.ai.automation.selfhealing.LocatorRepository;
import com.ai.automation.selfhealing.SelfHealingLocator;
import io.github.bonigarcia.wdm.WebDriverManager;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.testng.Assert;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.AfterSuite;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.Test;

public class SelfHealingTest {

    private static final Logger logger =
            LoggerFactory.getLogger(SelfHealingTest.class);

    private WebDriver driver;
    private LocatorRepository repository;

    @BeforeMethod
    public void setUp() {
        WebDriverManager.chromedriver().setup();
        driver = new ChromeDriver();
        driver.manage().window().maximize();
        driver.get(ConfigManager.getInstance().get("app.url"));

        repository = new LocatorRepository();
    }

    @Test
    public void testNormalLocator_NoHealingNeeded() {
        SelfHealingLocator locator =
                new SelfHealingLocator(driver, repository);

        WebElement usernameField = locator.find("username");
        usernameField.sendKeys(
                ConfigManager.getInstance().get("app.username"));

        logger.info("Test 1 complete — primary locator worked, "
                + "as expected");
    }

    @Test
    public void testBrokenLocator_TriggersHealing() {
        // Simulate a developer renaming the element's id —
        // register a WRONG primary locator on purpose
        repository.register("username",
                By.id("username-RENAMED-BY-DEV"), // broken — id no longer exists
                By.name("username"),               // this one still works
                By.cssSelector("input[type='text']"));

        SelfHealingLocator healingLocator =
                new SelfHealingLocator(driver, repository);

        WebElement usernameField = healingLocator.find("username");

        Assert.assertNotNull(usernameField,
                "Element should still be found via fallback "
                        + "locator even though primary was broken");

        logger.info("Test 2 complete — primary locator was "
                + "broken, but self-healing recovered the element");
    }

    @AfterMethod
    public void tearDown() {
        if (driver != null) {
            driver.quit();
        }
    }

    @AfterSuite
    public void printHealingReport() {
        HealingReport.printSummary();
    }
}