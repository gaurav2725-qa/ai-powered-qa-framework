package com.ai.automation.testdata;

public class TestUser {

    private final String firstName;
    private final String lastName;
    private final String email;
    private final String username;
    private final String password;
    private final int age;
    private final String phoneNumber;
    private final String address;

    public TestUser(String firstName, String lastName,
                    String email, String username,
                    String password, int age,
                    String phoneNumber, String address) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.username = username;
        this.password = password;
        this.age = age;
        this.phoneNumber = phoneNumber;
        this.address = address;
    }

    public String getFirstName() { return firstName; }
    public String getLastName()  { return lastName; }
    public String getEmail()     { return email; }
    public String getUsername()  { return username; }
    public String getPassword()  { return password; }
    public int getAge()          { return age; }
    public String getPhoneNumber() { return phoneNumber; }
    public String getAddress()   { return address; }

    @Override
    public String toString() {
        return "TestUser{name='" + firstName + " " + lastName
                + "', email='" + email + "', username='"
                + username + "', age=" + age + "}";
    }
}