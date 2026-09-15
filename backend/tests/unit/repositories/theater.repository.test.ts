import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { theaterRepository } from "../../../src/database/repositories";
import { prisma } from "../../../src/database/prisma.service";

describe("TheaterRepository", () => {
  let testUserId: string;
  let testTheaterId: string;

  beforeAll(async () => {
    // Create a test user to be the theater owner
    const user = await prisma.user.create({
      data: {
        email: `theater-owner-${Date.now()}@example.com`,
        name: "Theater Owner",
        role: "THEATER_OWNER",
        notificationPrefs: { email: true, sms: false, push: false },
      },
    });
    testUserId = user.id;
  });

  afterAll(async () => {
    // Cleanup test data
    if (testTheaterId) {
      await prisma.theater.delete({ where: { id: testTheaterId } }).catch(() => {});
    }
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    }
  });

  it("should create a theater", async () => {
    const theaterData = {
      name: "Grand Cinema",
      ownerId: testUserId,
      address: "123 Main St",
      city: "New York",
      state: "NY",
      postalCode: "10001",
      country: "USA",
      latitude: 40.7128,
      longitude: -74.006,
      timezone: "America/New_York",
      amenities: {
        parking: true,
        foodCourt: true,
        accessibility: true,
      },
    };

    const theater = await theaterRepository.create(theaterData);
    testTheaterId = theater.id;

    expect(theater).toBeDefined();
    expect(theater.name).toBe(theaterData.name);
    expect(theater.latitude).toBe(theaterData.latitude);
    expect(theater.longitude).toBe(theaterData.longitude);
  });

  it("should validate coordinates", () => {
    expect(theaterRepository.validateCoordinates(40.7128, -74.006)).toBe(true);
    expect(theaterRepository.validateCoordinates(91, 0)).toBe(false);
    expect(theaterRepository.validateCoordinates(0, 181)).toBe(false);
    expect(theaterRepository.validateCoordinates(-91, 0)).toBe(false);
  });

  it("should find nearby theaters", async () => {
    // Create a theater
    const theater = await theaterRepository.create({
      name: "Nearby Cinema",
      ownerId: testUserId,
      address: "456 Broadway",
      city: "New York",
      state: "NY",
      postalCode: "10002",
      country: "USA",
      latitude: 40.7589,
      longitude: -73.9851,
      timezone: "America/New_York",
      amenities: {},
    });

    // Search for theaters within 10km of Times Square
    const nearbyTheaters = await theaterRepository.findNearby(40.758, -73.9855, 10);

    expect(nearbyTheaters.length).toBeGreaterThan(0);
    expect(nearbyTheaters[0]).toHaveProperty("distance");

    // Cleanup
    await prisma.theater.delete({ where: { id: theater.id } });
  });

  it("should find theaters by city", async () => {
    const theater = await theaterRepository.create({
      name: "City Cinema",
      ownerId: testUserId,
      address: "789 Park Ave",
      city: "Los Angeles",
      state: "CA",
      postalCode: "90001",
      country: "USA",
      latitude: 34.0522,
      longitude: -118.2437,
      timezone: "America/Los_Angeles",
      amenities: {},
    });

    const theaters = await theaterRepository.findByCity("Los Angeles");
    expect(theaters.length).toBeGreaterThan(0);
    expect(theaters.some((t) => t.id === theater.id)).toBe(true);

    // Cleanup
    await prisma.theater.delete({ where: { id: theater.id } });
  });

  it("should create a screen", async () => {
    const theater = await theaterRepository.create({
      name: "Screen Test Cinema",
      ownerId: testUserId,
      address: "321 Test St",
      city: "Boston",
      state: "MA",
      postalCode: "02101",
      country: "USA",
      latitude: 42.3601,
      longitude: -71.0589,
      timezone: "America/New_York",
      amenities: {},
    });

    const screenData = {
      theaterId: theater.id,
      screenNumber: 1,
      screenType: "IMAX",
      capacity: 200,
      seats: [
        { id: "A1", row: "A", column: 1, type: "STANDARD", isBlocked: false, basePrice: 15 },
        { id: "A2", row: "A", column: 2, type: "STANDARD", isBlocked: false, basePrice: 15 },
      ],
    };

    const screen = await theaterRepository.createScreen(screenData);

    expect(screen).toBeDefined();
    expect(screen.screenNumber).toBe(1);
    expect(screen.screenType).toBe("IMAX");
    expect(screen.capacity).toBe(200);

    // Cleanup
    await prisma.screen.delete({ where: { id: screen.id } });
    await prisma.theater.delete({ where: { id: theater.id } });
  });

  it("should check if screen number exists", async () => {
    const theater = await theaterRepository.create({
      name: "Duplicate Screen Test",
      ownerId: testUserId,
      address: "555 Test Ave",
      city: "Chicago",
      state: "IL",
      postalCode: "60601",
      country: "USA",
      latitude: 41.8781,
      longitude: -87.6298,
      timezone: "America/Chicago",
      amenities: {},
    });

    const screen = await theaterRepository.createScreen({
      theaterId: theater.id,
      screenNumber: 1,
      screenType: "2D",
      capacity: 100,
      seats: [],
    });

    const exists = await theaterRepository.screenNumberExists(theater.id, 1);
    expect(exists).toBe(true);

    const notExists = await theaterRepository.screenNumberExists(theater.id, 99);
    expect(notExists).toBe(false);

    // Cleanup
    await prisma.screen.delete({ where: { id: screen.id } });
    await prisma.theater.delete({ where: { id: theater.id } });
  });
});
