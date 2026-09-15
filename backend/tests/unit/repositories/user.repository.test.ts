import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { userRepository } from "../../../src/database/repositories";
import { prisma } from "../../../src/database/prisma.service";
import { UserRole } from "@prisma/client";

describe("UserRepository", () => {
  let testUserId: string;

  afterAll(async () => {
    // Cleanup test data
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    }
  });

  it("should create a user", async () => {
    const userData = {
      email: `test-${Date.now()}@example.com`,
      password: "hashedPassword123",
      name: "Test User",
      notificationPrefs: {
        email: true,
        sms: false,
        push: true,
      },
    };

    const user = await userRepository.create(userData);
    testUserId = user.id;

    expect(user).toBeDefined();
    expect(user.email).toBe(userData.email);
    expect(user.name).toBe(userData.name);
    expect(user.role).toBe(UserRole.CUSTOMER);
  });

  it("should find user by email", async () => {
    const email = `test-find-${Date.now()}@example.com`;
    const user = await userRepository.create({
      email,
      name: "Find Test",
      notificationPrefs: { email: true, sms: false, push: false },
    });

    const foundUser = await userRepository.findByEmail(email);
    expect(foundUser).toBeDefined();
    expect(foundUser?.email).toBe(email);

    // Cleanup
    await prisma.user.delete({ where: { id: user.id } });
  });

  it("should update user", async () => {
    const user = await userRepository.create({
      email: `test-update-${Date.now()}@example.com`,
      name: "Update Test",
      notificationPrefs: { email: true, sms: false, push: false },
    });

    const updatedUser = await userRepository.update(user.id, {
      name: "Updated Name",
    });

    expect(updatedUser.name).toBe("Updated Name");

    // Cleanup
    await prisma.user.delete({ where: { id: user.id } });
  });

  it("should soft delete user", async () => {
    const user = await userRepository.create({
      email: `test-delete-${Date.now()}@example.com`,
      name: "Delete Test",
      notificationPrefs: { email: true, sms: false, push: false },
    });

    await userRepository.softDelete(user.id);

    const deletedUser = await userRepository.findById(user.id);
    expect(deletedUser).toBeNull();

    // Cleanup
    await prisma.user.delete({ where: { id: user.id } });
  });

  it("should increment failed login attempts", async () => {
    const user = await userRepository.create({
      email: `test-login-${Date.now()}@example.com`,
      name: "Login Test",
      notificationPrefs: { email: true, sms: false, push: false },
    });

    const updatedUser = await userRepository.incrementFailedLoginAttempts(user.id);
    expect(updatedUser.failedLoginAttempts).toBe(1);

    // Cleanup
    await prisma.user.delete({ where: { id: user.id } });
  });

  it("should update loyalty points", async () => {
    const user = await userRepository.create({
      email: `test-loyalty-${Date.now()}@example.com`,
      name: "Loyalty Test",
      notificationPrefs: { email: true, sms: false, push: false },
    });

    const updatedUser = await userRepository.updateLoyaltyPoints(user.id, 100, "add");
    expect(updatedUser.loyaltyPoints).toBe(100);

    // Cleanup
    await prisma.user.delete({ where: { id: user.id } });
  });
});
