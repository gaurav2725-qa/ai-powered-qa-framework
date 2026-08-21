package com.ai.automation.testdata;

import net.datafaker.Faker;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class TestDataGenerator {

    private static final Logger logger =
            LoggerFactory.getLogger(TestDataGenerator.class);

    private final Faker faker;
    private final Random random;

    public TestDataGenerator() {
        this.faker = new Faker();
        this.random = new Random();
    }

    public TestDataGenerator(long seed) {
        this.faker = new Faker(new Random(seed));
        this.random = new Random(seed);
    }

    public TestUser generateValidUser() {
        String firstName = faker.name().firstName();
        String lastName = faker.name().lastName();
        String username = (firstName + "."
                + lastName + faker.number()
                .numberBetween(100, 999)).toLowerCase();
        String email = username + "@testmail.com";

        TestUser user = new TestUser(
                firstName,
                lastName,
                email,
                username,
                generateStrongPassword(),
                faker.number().numberBetween(18, 65),
                faker.phoneNumber().phoneNumber(),
                faker.address().fullAddress()
        );

        logger.info("Generated test user: {}", user);
        return user;
    }

    public List<TestUser> generateBulkUsers(int count) {
        List<TestUser> users = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            users.add(generateValidUser());
        }
        logger.info("Generated {} bulk test users", count);
        return users;
    }

    public List<TestUser> generateEdgeCaseUsers() {
        List<TestUser> edgeCases = new ArrayList<>();

        edgeCases.add(new TestUser(
                "Min", "Age", "minage@test.com",
                "minage_user", "P@ssw0rd123",
                18, "1234567890", "Edge Case Address"));

        edgeCases.add(new TestUser(
                "Max", "Age", "maxage@test.com",
                "maxage_user", "P@ssw0rd123",
                99, "1234567890", "Edge Case Address"));

        edgeCases.add(new TestUser(
                "A".repeat(50), "B".repeat(50),
                "longname@test.com", "longname_user",
                "P@ssw0rd123", 30,
                "1234567890", "Edge Case Address"));

        edgeCases.add(new TestUser(
                "O'Brien-Smith", "Müller",
                "special.chars@test.com", "special_user",
                "P@ssw0rd123", 30,
                "1234567890", "Edge Case Address"));

        edgeCases.add(new TestUser(
                "Min", "Email", "a@b.co",
                "minemail_user", "P@ssw0rd123",
                30, "1234567890", "Edge Case Address"));

        logger.info("Generated {} edge case users for "
                + "boundary testing", edgeCases.size());
        return edgeCases;
    }

    private String generateStrongPassword() {
        String upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        String lower = "abcdefghijklmnopqrstuvwxyz";
        String digits = "0123456789";
        String special = "!@#$%^&*";

        StringBuilder password = new StringBuilder();
        password.append(upper.charAt(
                random.nextInt(upper.length())));
        password.append(lower.charAt(
                random.nextInt(lower.length())));
        password.append(digits.charAt(
                random.nextInt(digits.length())));
        password.append(special.charAt(
                random.nextInt(special.length())));

        for (int i = 0; i < 6; i++) {
            String allChars = upper + lower + digits + special;
            password.append(allChars.charAt(
                    random.nextInt(allChars.length())));
        }

        return password.toString();
    }
}