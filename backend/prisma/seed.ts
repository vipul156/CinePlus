import {
  PrismaClient,
  UserRole,
  ShowtimeStatus,
  BookingStatus,
  PaymentStatus,
  PaymentProvider,
  NotificationType,
} from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // Note: For MongoDB, we skip clearing data if not in replica set mode
  // In production, use MongoDB replica sets for transaction support
  try {
    console.log("🧹 Cleaning existing data...");
    await prisma.auditLog.deleteMany();
    await prisma.securityEvent.deleteMany();
    await prisma.emailLog.deleteMany();
    await prisma.sMSLog.deleteMany();
    await prisma.waitlist.deleteMany();
    await prisma.invoice.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.showtime.deleteMany();
    await prisma.screen.deleteMany();
    await prisma.theater.deleteMany();
    await prisma.review.deleteMany();
    await prisma.movie.deleteMany();
    await prisma.inAppNotification.deleteMany();
    await prisma.pointsTransaction.deleteMany();
    await prisma.deviceToken.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.promoCode.deleteMany();
    await prisma.giftCard.deleteMany();
    await prisma.systemConfig.deleteMany();
    console.log("✅ Existing data cleaned");
  } catch (error: any) {
    if (error.code === "P2031") {
      console.log("⚠️  MongoDB replica set not configured - skipping data cleanup");
      console.log("   Seeding will add new data to existing collections");
    } else {
      throw error;
    }
  }

  console.log("✅ Existing data cleaned");

  // Seed Users
  console.log("👥 Seeding users...");
  const hashedPassword = await bcrypt.hash("Password123!", 12);

  const admin = await prisma.user.create({
    data: {
      email: "admin@cineplus.com",
      password: hashedPassword,
      name: "Admin User",
      phoneNumber: "+1234567890",
      role: UserRole.ADMIN,
      isEmailVerified: true,
      notificationPrefs: { email: true, sms: true, push: true },
      loyaltyPoints: 0,
    },
  });

  const theaterOwner = await prisma.user.create({
    data: {
      email: "owner@cineplus.com",
      password: hashedPassword,
      name: "Theater Owner",
      phoneNumber: "+1234567891",
      role: UserRole.THEATER_OWNER,
      isEmailVerified: true,
      notificationPrefs: { email: true, sms: true, push: true },
      loyaltyPoints: 0,
    },
  });

  const customers = await Promise.all([
    prisma.user.create({
      data: {
        email: "john.doe@example.com",
        password: hashedPassword,
        name: "John Doe",
        phoneNumber: "+1234567892",
        role: UserRole.CUSTOMER,
        isEmailVerified: true,
        notificationPrefs: { email: true, sms: true, push: true },
        loyaltyPoints: 150,
      },
    }),
    prisma.user.create({
      data: {
        email: "jane.smith@example.com",
        password: hashedPassword,
        name: "Jane Smith",
        phoneNumber: "+1234567893",
        role: UserRole.CUSTOMER,
        isEmailVerified: true,
        notificationPrefs: { email: true, sms: false, push: true },
        loyaltyPoints: 250,
      },
    }),
    prisma.user.create({
      data: {
        email: "bob.wilson@example.com",
        password: hashedPassword,
        name: "Bob Wilson",
        phoneNumber: "+1234567894",
        role: UserRole.CUSTOMER,
        isEmailVerified: false,
        notificationPrefs: { email: true, sms: true, push: false },
        loyaltyPoints: 50,
      },
    }),
  ]);

  console.log(`✅ Created ${customers.length + 2} users`);

  // Seed Movies
  console.log("🎬 Seeding movies...");
  const movies = await Promise.all([
    prisma.movie.create({
      data: {
        title: "The Quantum Paradox",
        description:
          "A mind-bending sci-fi thriller about a physicist who discovers a way to manipulate time, but at a terrible cost.",
        duration: 142,
        genres: ["Sci-Fi", "Thriller", "Drama"],
        rating: "PG-13",
        releaseDate: new Date("2024-03-15"),
        languages: ["English", "Spanish"],
        posterImages: {
          thumbnail:
            "https://res.cloudinary.com/demo/image/upload/c_thumb,w_200/quantum-paradox.jpg",
          medium: "https://res.cloudinary.com/demo/image/upload/c_scale,w_500/quantum-paradox.jpg",
          large: "https://res.cloudinary.com/demo/image/upload/c_scale,w_1000/quantum-paradox.jpg",
          original: "https://res.cloudinary.com/demo/image/upload/quantum-paradox.jpg",
        },
        trailerUrls: ["https://www.youtube.com/watch?v=example1"],
        cast: [
          { name: "Emma Stone", role: "Dr. Sarah Chen", image: "https://example.com/emma.jpg" },
          { name: "Oscar Isaac", role: "Dr. Marcus Webb", image: "https://example.com/oscar.jpg" },
        ],
        crew: [
          { name: "Christopher Nolan", role: "Director" },
          { name: "Hans Zimmer", role: "Composer" },
        ],
        averageRating: 4.5,
        totalReviews: 1250,
        trendingScore: 95.5,
      },
    }),
    prisma.movie.create({
      data: {
        title: "Laughter Therapy",
        description:
          "A heartwarming comedy about a struggling comedian who finds unexpected success through unconventional therapy sessions.",
        duration: 108,
        genres: ["Comedy", "Drama"],
        rating: "PG",
        releaseDate: new Date("2024-02-20"),
        languages: ["English"],
        posterImages: {
          thumbnail:
            "https://res.cloudinary.com/demo/image/upload/c_thumb,w_200/laughter-therapy.jpg",
          medium: "https://res.cloudinary.com/demo/image/upload/c_scale,w_500/laughter-therapy.jpg",
          large: "https://res.cloudinary.com/demo/image/upload/c_scale,w_1000/laughter-therapy.jpg",
          original: "https://res.cloudinary.com/demo/image/upload/laughter-therapy.jpg",
        },
        trailerUrls: ["https://www.youtube.com/watch?v=example2"],
        cast: [
          { name: "Kevin Hart", role: "Mike Johnson", image: "https://example.com/kevin.jpg" },
          {
            name: "Tiffany Haddish",
            role: "Dr. Lisa Brown",
            image: "https://example.com/tiffany.jpg",
          },
        ],
        crew: [
          { name: "Judd Apatow", role: "Director" },
          { name: "Michael Giacchino", role: "Composer" },
        ],
        averageRating: 4.2,
        totalReviews: 890,
        trendingScore: 82.3,
      },
    }),
    prisma.movie.create({
      data: {
        title: "Shadow of the Dragon",
        description:
          "An epic fantasy adventure following a young warrior on a quest to defeat an ancient dragon threatening the kingdom.",
        duration: 156,
        genres: ["Fantasy", "Action", "Adventure"],
        rating: "PG-13",
        releaseDate: new Date("2024-01-10"),
        languages: ["English", "Mandarin"],
        posterImages: {
          thumbnail: "https://res.cloudinary.com/demo/image/upload/c_thumb,w_200/shadow-dragon.jpg",
          medium: "https://res.cloudinary.com/demo/image/upload/c_scale,w_500/shadow-dragon.jpg",
          large: "https://res.cloudinary.com/demo/image/upload/c_scale,w_1000/shadow-dragon.jpg",
          original: "https://res.cloudinary.com/demo/image/upload/shadow-dragon.jpg",
        },
        trailerUrls: ["https://www.youtube.com/watch?v=example3"],
        cast: [
          { name: "Tom Holland", role: "Kai the Warrior", image: "https://example.com/tom.jpg" },
          { name: "Zendaya", role: "Princess Aria", image: "https://example.com/zendaya.jpg" },
        ],
        crew: [
          { name: "Peter Jackson", role: "Director" },
          { name: "Howard Shore", role: "Composer" },
        ],
        averageRating: 4.7,
        totalReviews: 2100,
        trendingScore: 88.9,
      },
    }),
    prisma.movie.create({
      data: {
        title: "Midnight in Paris Redux",
        description:
          "A romantic drama about two strangers who meet by chance in Paris and spend one magical night exploring the city.",
        duration: 95,
        genres: ["Romance", "Drama"],
        rating: "R",
        releaseDate: new Date("2024-04-05"),
        languages: ["English", "French"],
        posterImages: {
          thumbnail:
            "https://res.cloudinary.com/demo/image/upload/c_thumb,w_200/midnight-paris.jpg",
          medium: "https://res.cloudinary.com/demo/image/upload/c_scale,w_500/midnight-paris.jpg",
          large: "https://res.cloudinary.com/demo/image/upload/c_scale,w_1000/midnight-paris.jpg",
          original: "https://res.cloudinary.com/demo/image/upload/midnight-paris.jpg",
        },
        trailerUrls: ["https://www.youtube.com/watch?v=example4"],
        cast: [
          { name: "Timothée Chalamet", role: "Alex", image: "https://example.com/timothee.jpg" },
          { name: "Florence Pugh", role: "Sophie", image: "https://example.com/florence.jpg" },
        ],
        crew: [
          { name: "Richard Linklater", role: "Director" },
          { name: "Alexandre Desplat", role: "Composer" },
        ],
        averageRating: 4.3,
        totalReviews: 650,
        trendingScore: 75.2,
      },
    }),
    prisma.movie.create({
      data: {
        title: "The Last Detective",
        description:
          "A gripping crime thriller about a retired detective pulled back into action to solve one final case.",
        duration: 128,
        genres: ["Crime", "Thriller", "Mystery"],
        rating: "R",
        releaseDate: new Date("2024-03-28"),
        languages: ["English"],
        posterImages: {
          thumbnail:
            "https://res.cloudinary.com/demo/image/upload/c_thumb,w_200/last-detective.jpg",
          medium: "https://res.cloudinary.com/demo/image/upload/c_scale,w_500/last-detective.jpg",
          large: "https://res.cloudinary.com/demo/image/upload/c_scale,w_1000/last-detective.jpg",
          original: "https://res.cloudinary.com/demo/image/upload/last-detective.jpg",
        },
        trailerUrls: ["https://www.youtube.com/watch?v=example5"],
        cast: [
          {
            name: "Denzel Washington",
            role: "Detective John Carter",
            image: "https://example.com/denzel.jpg",
          },
          {
            name: "Viola Davis",
            role: "Captain Sarah Miller",
            image: "https://example.com/viola.jpg",
          },
        ],
        crew: [
          { name: "David Fincher", role: "Director" },
          { name: "Trent Reznor", role: "Composer" },
        ],
        averageRating: 4.6,
        totalReviews: 1580,
        trendingScore: 91.7,
      },
    }),
  ]);

  console.log(`✅ Created ${movies.length} movies`);

  // Seed Theaters
  console.log("🏢 Seeding theaters...");
  const theaters = await Promise.all([
    prisma.theater.create({
      data: {
        name: "CinePlus Downtown",
        ownerId: theaterOwner.id,
        address: "123 Main Street",
        city: "New York",
        state: "NY",
        postalCode: "10001",
        country: "USA",
        latitude: 40.7589,
        longitude: -73.9851,
        timezone: "America/New_York",
        amenities: {
          parking: true,
          foodCourt: true,
          restrooms: true,
          accessibility: { wheelchairAccess: true, hearingAssistance: true },
        },
      },
    }),
    prisma.theater.create({
      data: {
        name: "CinePlus Westside",
        ownerId: theaterOwner.id,
        address: "456 West Avenue",
        city: "Los Angeles",
        state: "CA",
        postalCode: "90001",
        country: "USA",
        latitude: 34.0522,
        longitude: -118.2437,
        timezone: "America/Los_Angeles",
        amenities: {
          parking: true,
          foodCourt: true,
          restrooms: true,
          accessibility: { wheelchairAccess: true, hearingAssistance: false },
        },
      },
    }),
  ]);

  console.log(`✅ Created ${theaters.length} theaters`);

  // Seed Screens
  console.log("🎥 Seeding screens...");
  const generateSeats = (rows: number, cols: number) => {
    const seats = [];
    const rowLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    for (let row = 0; row < rows; row++) {
      for (let col = 1; col <= cols; col++) {
        let seatType = "Standard";
        let basePrice = 12.0;

        // Premium seats (middle rows)
        if (row >= Math.floor(rows / 3) && row < Math.floor((2 * rows) / 3)) {
          seatType = "Premium";
          basePrice = 18.0;
        }

        // VIP seats (last 2 rows)
        if (row >= rows - 2) {
          seatType = "VIP";
          basePrice = 25.0;
        }

        seats.push({
          id: `${rowLabels[row]}${col}`,
          row: rowLabels[row],
          column: col,
          type: seatType,
          isBlocked: false,
          basePrice,
        });
      }
    }

    return seats;
  };

  const screens = await Promise.all([
    // Downtown Theater Screens
    prisma.screen.create({
      data: {
        theaterId: theaters[0].id,
        screenNumber: 1,
        screenType: "IMAX",
        capacity: 150,
        seats: generateSeats(10, 15),
      },
    }),
    prisma.screen.create({
      data: {
        theaterId: theaters[0].id,
        screenNumber: 2,
        screenType: "3D",
        capacity: 120,
        seats: generateSeats(10, 12),
      },
    }),
    prisma.screen.create({
      data: {
        theaterId: theaters[0].id,
        screenNumber: 3,
        screenType: "2D",
        capacity: 100,
        seats: generateSeats(10, 10),
      },
    }),
    // Westside Theater Screens
    prisma.screen.create({
      data: {
        theaterId: theaters[1].id,
        screenNumber: 1,
        screenType: "Dolby",
        capacity: 180,
        seats: generateSeats(12, 15),
      },
    }),
    prisma.screen.create({
      data: {
        theaterId: theaters[1].id,
        screenNumber: 2,
        screenType: "2D",
        capacity: 90,
        seats: generateSeats(9, 10),
      },
    }),
  ]);

  console.log(`✅ Created ${screens.length} screens`);

  // Seed Showtimes
  console.log("⏰ Seeding showtimes...");
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 2);

  const createShowtime = (
    movieId: string,
    screenId: string,
    date: Date,
    hour: number,
    duration: number,
    capacity: number
  ) => {
    const startTime = new Date(date);
    startTime.setHours(hour, 0, 0, 0);

    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + duration + 30); // Add 30min buffer

    return {
      movieId,
      screenId,
      startTime,
      endTime,
      basePrice: 15.0,
      pricingRules: {
        timeMultiplier: hour < 17 ? 0.8 : 1.0, // Matinee discount
        demandMultiplier: 1.0,
        specialEvent: false,
      },
      availableSeats: capacity,
      totalSeats: capacity,
      occupancyRate: 0,
      status: ShowtimeStatus.ACTIVE,
    };
  };

  const showtimes = await Promise.all([
    // Downtown Theater - Screen 1 (IMAX) - The Quantum Paradox
    prisma.showtime.create({
      data: createShowtime(movies[0].id, screens[0].id, today, 14, movies[0].duration, 150),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[0].id, screens[0].id, today, 19, movies[0].duration, 150),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[0].id, screens[0].id, tomorrow, 14, movies[0].duration, 150),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[0].id, screens[0].id, tomorrow, 19, movies[0].duration, 150),
    }),

    // Downtown Theater - Screen 2 (3D) - Shadow of the Dragon
    prisma.showtime.create({
      data: createShowtime(movies[2].id, screens[1].id, today, 13, movies[2].duration, 120),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[2].id, screens[1].id, today, 18, movies[2].duration, 120),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[2].id, screens[1].id, tomorrow, 13, movies[2].duration, 120),
    }),

    // Downtown Theater - Screen 3 (2D) - Laughter Therapy
    prisma.showtime.create({
      data: createShowtime(movies[1].id, screens[2].id, today, 15, movies[1].duration, 100),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[1].id, screens[2].id, today, 20, movies[1].duration, 100),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[1].id, screens[2].id, tomorrow, 15, movies[1].duration, 100),
    }),

    // Westside Theater - Screen 1 (Dolby) - The Last Detective
    prisma.showtime.create({
      data: createShowtime(movies[4].id, screens[3].id, today, 16, movies[4].duration, 180),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[4].id, screens[3].id, today, 21, movies[4].duration, 180),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[4].id, screens[3].id, tomorrow, 16, movies[4].duration, 180),
    }),

    // Westside Theater - Screen 2 (2D) - Midnight in Paris Redux
    prisma.showtime.create({
      data: createShowtime(movies[3].id, screens[4].id, today, 17, movies[3].duration, 90),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[3].id, screens[4].id, today, 22, movies[3].duration, 90),
    }),
    prisma.showtime.create({
      data: createShowtime(movies[3].id, screens[4].id, tomorrow, 17, movies[3].duration, 90),
    }),
  ]);

  console.log(`✅ Created ${showtimes.length} showtimes`);

  // Seed Reviews
  console.log("⭐ Seeding reviews...");
  const reviews = await Promise.all([
    prisma.review.create({
      data: {
        movieId: movies[0].id,
        userId: customers[0].id,
        rating: 5,
        reviewText: "Absolutely mind-blowing! The plot twists kept me on the edge of my seat.",
      },
    }),
    prisma.review.create({
      data: {
        movieId: movies[0].id,
        userId: customers[1].id,
        rating: 4,
        reviewText: "Great movie, but a bit confusing at times. Still highly recommend!",
      },
    }),
    prisma.review.create({
      data: {
        movieId: movies[1].id,
        userId: customers[0].id,
        rating: 4,
        reviewText: "Hilarious from start to finish. Kevin Hart was perfect in this role.",
      },
    }),
    prisma.review.create({
      data: {
        movieId: movies[2].id,
        userId: customers[1].id,
        rating: 5,
        reviewText: "Epic fantasy at its finest. The dragon scenes were spectacular!",
      },
    }),
  ]);

  console.log(`✅ Created ${reviews.length} reviews`);

  // Seed Bookings
  console.log("🎫 Seeding bookings...");
  const generateQRCode = () => `QR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const generateBookingRef = () =>
    `BK-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

  const bookings = await Promise.all([
    prisma.booking.create({
      data: {
        userId: customers[0].id,
        showtimeId: showtimes[0].id,
        bookingReference: generateBookingRef(),
        seats: [
          { id: "E7", row: "E", column: 7, type: "Premium", price: 18.0 },
          { id: "E8", row: "E", column: 8, type: "Premium", price: 18.0 },
        ],
        seatCount: 2,
        subtotal: 36.0,
        tax: 3.6,
        totalAmount: 39.6,
        status: BookingStatus.CONFIRMED,
        paymentMethod: "credit_card",
        paymentStatus: PaymentStatus.COMPLETED,
        qrCode: generateQRCode(),
        confirmedAt: new Date(),
        expiresAt: showtimes[0].startTime,
      },
    }),
    prisma.booking.create({
      data: {
        userId: customers[1].id,
        showtimeId: showtimes[4].id,
        bookingReference: generateBookingRef(),
        seats: [
          { id: "F5", row: "F", column: 5, type: "Premium", price: 18.0 },
          { id: "F6", row: "F", column: 6, type: "Premium", price: 18.0 },
          { id: "F7", row: "F", column: 7, type: "Premium", price: 18.0 },
        ],
        seatCount: 3,
        subtotal: 54.0,
        tax: 5.4,
        totalAmount: 59.4,
        status: BookingStatus.CONFIRMED,
        paymentMethod: "upi",
        paymentStatus: PaymentStatus.COMPLETED,
        qrCode: generateQRCode(),
        confirmedAt: new Date(),
        expiresAt: showtimes[4].startTime,
      },
    }),
    prisma.booking.create({
      data: {
        userId: customers[0].id,
        showtimeId: showtimes[7].id,
        bookingReference: generateBookingRef(),
        seats: [
          { id: "I8", row: "I", column: 8, type: "VIP", price: 25.0 },
          { id: "I9", row: "I", column: 9, type: "VIP", price: 25.0 },
        ],
        seatCount: 2,
        subtotal: 50.0,
        discount: 5.0,
        tax: 4.5,
        totalAmount: 49.5,
        promoCode: "WELCOME10",
        promoDiscount: 5.0,
        status: BookingStatus.CONFIRMED,
        paymentMethod: "credit_card",
        paymentStatus: PaymentStatus.COMPLETED,
        qrCode: generateQRCode(),
        confirmedAt: new Date(),
        expiresAt: showtimes[7].startTime,
      },
    }),
  ]);

  console.log(`✅ Created ${bookings.length} bookings`);

  // Seed Payments
  console.log("💳 Seeding payments...");
  const payments = await Promise.all([
    prisma.payment.create({
      data: {
        bookingId: bookings[0].id,
        transactionId: `txn_${Date.now()}_1`,
        provider: PaymentProvider.STRIPE,
        amount: 39.6,
        currency: "USD",
        status: PaymentStatus.COMPLETED,
        paymentMethod: "card",
        metadata: { cardLast4: "4242", cardBrand: "visa" },
      },
    }),
    prisma.payment.create({
      data: {
        bookingId: bookings[1].id,
        transactionId: `txn_${Date.now()}_2`,
        provider: PaymentProvider.RAZORPAY,
        amount: 59.4,
        currency: "USD",
        status: PaymentStatus.COMPLETED,
        paymentMethod: "upi",
        metadata: { upiId: "user@paytm" },
      },
    }),
    prisma.payment.create({
      data: {
        bookingId: bookings[2].id,
        transactionId: `txn_${Date.now()}_3`,
        provider: PaymentProvider.STRIPE,
        amount: 49.5,
        currency: "USD",
        status: PaymentStatus.COMPLETED,
        paymentMethod: "card",
        metadata: { cardLast4: "5555", cardBrand: "mastercard" },
      },
    }),
  ]);

  console.log(`✅ Created ${payments.length} payments`);

  // Seed Promo Codes
  console.log("🎁 Seeding promo codes...");
  const promoCodes = await Promise.all([
    prisma.promoCode.create({
      data: {
        code: "WELCOME10",
        type: "percentage",
        value: 10,
        minAmount: 20,
        maxDiscount: 10,
        usageLimit: 100,
        usageCount: 1,
        isActive: true,
        validFrom: new Date("2024-01-01"),
        validUntil: new Date("2024-12-31"),
      },
    }),
    prisma.promoCode.create({
      data: {
        code: "WEEKEND20",
        type: "percentage",
        value: 20,
        minAmount: 50,
        maxDiscount: 20,
        usageLimit: 50,
        usageCount: 0,
        isActive: true,
        validFrom: new Date("2024-01-01"),
        validUntil: new Date("2024-12-31"),
      },
    }),
    prisma.promoCode.create({
      data: {
        code: "FLAT5",
        type: "fixed",
        value: 5,
        minAmount: 15,
        usageLimit: 200,
        usageCount: 0,
        isActive: true,
        validFrom: new Date("2024-01-01"),
        validUntil: new Date("2024-12-31"),
      },
    }),
  ]);

  console.log(`✅ Created ${promoCodes.length} promo codes`);

  // Seed Notifications
  console.log("🔔 Seeding notifications...");
  const notifications = await Promise.all([
    prisma.inAppNotification.create({
      data: {
        userId: customers[0].id,
        type: NotificationType.BOOKING,
        title: "Booking Confirmed",
        message: "Your booking for The Quantum Paradox has been confirmed!",
        data: { bookingId: bookings[0].id },
        isRead: true,
        readAt: new Date(),
      },
    }),
    prisma.inAppNotification.create({
      data: {
        userId: customers[1].id,
        type: NotificationType.BOOKING,
        title: "Booking Confirmed",
        message: "Your booking for Shadow of the Dragon has been confirmed!",
        data: { bookingId: bookings[1].id },
        isRead: false,
      },
    }),
    prisma.inAppNotification.create({
      data: {
        userId: customers[0].id,
        type: NotificationType.PROMOTIONAL,
        title: "Weekend Special",
        message: "Get 20% off on all weekend bookings with code WEEKEND20!",
        isRead: false,
      },
    }),
  ]);

  console.log(`✅ Created ${notifications.length} notifications`);

  // Seed Points Transactions
  console.log("💎 Seeding loyalty points transactions...");
  const pointsTransactions = await Promise.all([
    prisma.pointsTransaction.create({
      data: {
        userId: customers[0].id,
        type: "earned",
        points: 50,
        description: "Points earned from booking",
        bookingId: bookings[0].id,
      },
    }),
    prisma.pointsTransaction.create({
      data: {
        userId: customers[1].id,
        type: "earned",
        points: 75,
        description: "Points earned from booking",
        bookingId: bookings[1].id,
      },
    }),
    prisma.pointsTransaction.create({
      data: {
        userId: customers[0].id,
        type: "earned",
        points: 100,
        description: "Welcome bonus",
      },
    }),
  ]);

  console.log(`✅ Created ${pointsTransactions.length} points transactions`);

  // Seed System Config
  console.log("⚙️ Seeding system configuration...");
  const systemConfigs = await Promise.all([
    prisma.systemConfig.create({
      data: {
        key: "booking_expiration_minutes",
        value: 10,
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: "seat_lock_duration_minutes",
        value: 10,
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: "cancellation_policy",
        value: {
          fullRefund: { hours: 24, percentage: 100 },
          partialRefund: { hours: 2, percentage: 50 },
          noRefund: { hours: 0, percentage: 0 },
        },
      },
    }),
    prisma.systemConfig.create({
      data: {
        key: "loyalty_points_rate",
        value: { pointsPerDollar: 10, redemptionRate: 0.01 },
      },
    }),
  ]);

  console.log(`✅ Created ${systemConfigs.length} system configurations`);

  // Summary
  console.log("\n✨ Database seeding completed successfully!");
  console.log("\n📊 Summary:");
  console.log(
    `   👥 Users: ${customers.length + 2} (1 admin, 1 theater owner, ${customers.length} customers)`
  );
  console.log(`   🎬 Movies: ${movies.length}`);
  console.log(`   🏢 Theaters: ${theaters.length}`);
  console.log(`   🎥 Screens: ${screens.length}`);
  console.log(`   ⏰ Showtimes: ${showtimes.length}`);
  console.log(`   ⭐ Reviews: ${reviews.length}`);
  console.log(`   🎫 Bookings: ${bookings.length}`);
  console.log(`   💳 Payments: ${payments.length}`);
  console.log(`   🎁 Promo Codes: ${promoCodes.length}`);
  console.log(`   🔔 Notifications: ${notifications.length}`);
  console.log(`   💎 Points Transactions: ${pointsTransactions.length}`);
  console.log(`   ⚙️ System Configs: ${systemConfigs.length}`);
  console.log("\n🔑 Test Credentials:");
  console.log("   Admin: admin@cineplus.com / Password123!");
  console.log("   Theater Owner: owner@cineplus.com / Password123!");
  console.log("   Customer 1: john.doe@example.com / Password123!");
  console.log("   Customer 2: jane.smith@example.com / Password123!");
  console.log("   Customer 3: bob.wilson@example.com / Password123!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
