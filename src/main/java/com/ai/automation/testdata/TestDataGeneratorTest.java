package com.ai.automation.tests;

import com.ai.automation.testdata.TestDataGenerator;
import com.ai.automation.testdata.TestUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.testng.Assert;
import org.testng.annotations.Test;

import java.util.List;

public class TestDataGeneratorTest {

    private static final Logger logger =
            LoggerFactory.getLogger(TestDataGeneratorTest.class);

    @Test
    public void testGenerateValidUser_HasAllFieldsPopulated() {
        TestDataGenerator generator = new TestDataGenerator();
        TestUser user = generator.generateValidUser();

        Assert.assertNotNull(user.getFirstName());
        Assert.assertNotNull(user.getEmail());
        Assert.assertTrue(user.getEmail().contains("@"));
        Assert.assertTrue(user.getAge() >= 18
                && user.getAge() <= 65);
        Assert.assertTrue(user.getPassword().length() >= 8);

        logger.info("Validated generated user structure: {}",
                user);
    }

    @Test
    public void testSeededGenerator_ProducesReproducibleData() {
        TestDataGenerator generator1 =
                new TestDataGenerator(12345L);
        TestDataGenerator generator2 =
                new TestDataGenerator(12345L);

        TestUser user1 = generator1.generateValidUser();
        TestUser user2 = generator2.generateValidUser();

        Assert.assertEquals(user1.getFirstName(),
                user2.getFirstName(),
                "Same seed should produce identical data — "
                        + "critical for reproducing failing test runs");

        logger.info("Reproducibility verified: seed 12345 "
                        + "consistently produces '{}'",
                user1.getFirstName());
    }

    @Test
    public void testGenerateBulkUsers_CreatesRequestedCount() {
        TestDataGenerator generator = new TestDataGenerator();
        List<TestUser> users = generator.generateBulkUsers(10);

        Assert.assertEquals(users.size(), 10,
                "Should generate exactly the requested count");

        logger.info("Generated {} bulk users successfully",
                users.size());
    }

    @Test
    public void testGenerateEdgeCaseUsers_CoversBoundaries() {
        TestDataGenerator generator = new TestDataGenerator();
        List<TestUser> edgeCases =
                generator.generateEdgeCaseUsers();

        Assert.assertFalse(edgeCases.isEmpty());

        boolean hasMinAge = edgeCases.stream()
                .anyMatch(u -> u.getAge() == 18);
        boolean hasMaxAge = edgeCases.stream()
                .anyMatch(u -> u.getAge() == 99);

        Assert.assertTrue(hasMinAge,
                "Edge cases should include minimum age boundary");
        Assert.assertTrue(hasMaxAge,
                "Edge cases should include maximum age boundary");

        edgeCases.forEach(u ->
                logger.info("Edge case user: {}", u));
    }
}