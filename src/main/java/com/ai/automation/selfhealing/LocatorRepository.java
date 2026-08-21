package com.ai.automation.selfhealing;

import org.openqa.selenium.By;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class LocatorRepository {

    private final Map<String, List<By>> repository =
            new HashMap<>();

    public LocatorRepository() {
        registerDefaultLocators();
    }

    private void registerDefaultLocators() {
        register("username",
                By.id("username"),
                By.name("username"),
                By.cssSelector("input[type='text']"));

        register("password",
                By.id("password"),
                By.name("password"),
                By.cssSelector("input[type='password']"));

        register("loginButton",
                By.id("submit"),
                By.cssSelector("button[type='submit']"),
                By.xpath("//button[contains(text(),'Login')]"));
    }

    public void register(String elementName, By... locators) {
        repository.put(elementName, new ArrayList<>(
                List.of(locators)));
    }

    public List<By> getStrategiesFor(String elementName) {
        return repository.getOrDefault(elementName,
                new ArrayList<>());
    }
}