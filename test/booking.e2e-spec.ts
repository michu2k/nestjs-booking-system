import { INestApplication, ValidationPipe, VersioningType } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { CreateBookingDto, UpdateBookingDto } from "../src/booking/booking.dto";
import { BookingStatus, UserRole } from "../src/prisma/generated/client";
import { PrismaService } from "../src/prisma/prisma.service";
import { createUser, E2eUser } from "./utils/create-user";

describe("BookingController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let bookingId: number;
  let serviceId: number;
  let owner: E2eUser;
  let otherUser: E2eUser;
  let manager: E2eUser;
  let admin: E2eUser;

  const BOOKING_URL = "/api/v1/booking";
  const HOUR_MS = 60 * 60 * 1000;
  const FUTURE_DATE = new Date(Date.now() + HOUR_MS);
  const SECOND_FUTURE_DATE = new Date(Date.now() + 2 * HOUR_MS);
  const THIRD_FUTURE_DATE = new Date(Date.now() + 3 * HOUR_MS);
  const PAST_DATE = new Date(Date.now() - HOUR_MS);
  const SECOND_PAST_DATE = new Date(Date.now() - 2 * HOUR_MS);

  const server = () => app.getHttpServer();

  const getBooking = (id?: number) => prismaService.booking.findUnique({ where: { id: id ?? bookingId } });

  const createRequest = (user: E2eUser) => request(server()).post(BOOKING_URL).set("Cookie", user.cookie);

  const findAllRequest = (user: E2eUser) => request(server()).get(BOOKING_URL).set("Cookie", user.cookie);

  const findOneRequest = (user: E2eUser) =>
    request(server()).get(`${BOOKING_URL}/${bookingId}`).set("Cookie", user.cookie);

  const cancelRequest = (user: E2eUser, id = bookingId) =>
    request(server()).post(`${BOOKING_URL}/${id}/cancel`).set("Cookie", user.cookie);

  const updateRequest = (user: E2eUser, id = bookingId) =>
    request(server()).patch(`${BOOKING_URL}/${id}`).set("Cookie", user.cookie);

  const deleteRequest = (user: E2eUser) =>
    request(server()).delete(`${BOOKING_URL}/${bookingId}`).set("Cookie", user.cookie);

  // Seeds a booking directly
  const seedBooking = (status: BookingStatus, from: Date, to: Date) =>
    prismaService.booking.create({ data: { status, from, to, userId: owner.id, serviceId } });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    prismaService = moduleRef.get(PrismaService);

    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.setGlobalPrefix("api");
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
    app.use(cookieParser());

    await app.init();

    owner = await createUser(app, UserRole.USER);
    otherUser = await createUser(app, UserRole.USER);
    manager = await createUser(app, UserRole.MANAGER);
    admin = await createUser(app, UserRole.ADMIN);

    const service = await prismaService.service.create({
      data: { name: "Booking e2e service", description: "Booking e2e service", price: 100 }
    });
    serviceId = service.id;
  });

  describe(`${BOOKING_URL} (POST)`, () => {
    it("creates a pending booking for the current user", async () => {
      const createBookingData: CreateBookingDto = {
        from: FUTURE_DATE,
        to: SECOND_FUTURE_DATE,
        serviceId
      };

      const { body } = await createRequest(owner).send(createBookingData).expect(201);
      const booking = await getBooking(body.id);

      expect(booking.userId).toBe(owner.id);
      expect(booking.serviceId).toBe(serviceId);
      expect(booking.status).toBe(BookingStatus.PENDING);

      // Save the bookingId for the next tests
      bookingId = body.id;
    });

    it("rejects an invalid body", async () => {
      const createBookingData: CreateBookingDto = {
        from: "not-a-date" as unknown as Date,
        to: FUTURE_DATE,
        serviceId
      };

      await createRequest(owner).send(createBookingData).expect(400);
    });

    it("rejects a start date in the past", async () => {
      const createBookingData: CreateBookingDto = { from: PAST_DATE, to: FUTURE_DATE, serviceId };

      await createRequest(owner).send(createBookingData).expect(400);
    });

    it("rejects an end date before the start date", async () => {
      const createBookingData: CreateBookingDto = { from: SECOND_FUTURE_DATE, to: FUTURE_DATE, serviceId };

      await createRequest(owner).send(createBookingData).expect(400);
    });
  });

  describe(`${BOOKING_URL} (GET)`, () => {
    it("returns the owner's bookings", async () => {
      const { body } = await findAllRequest(owner).expect(200);
      const bookingIds = body.map(({ id }: { id: number }) => id);

      expect(bookingIds).toContain(bookingId);
    });

    it("excludes the booking from another user's list", async () => {
      const { body } = await findAllRequest(otherUser).expect(200);
      const bookingIds = body.map(({ id }: { id: number }) => id);

      expect(bookingIds).not.toContain(bookingId);
    });
  });

  describe(`${BOOKING_URL}/:id (GET)`, () => {
    it("returns the owner's booking", async () => {
      const { body } = await findOneRequest(owner).expect(200);

      expect(body.id).toBe(bookingId);
      expect(body.from).toBe(FUTURE_DATE.toISOString());
      expect(body.to).toBe(SECOND_FUTURE_DATE.toISOString());
    });

    it("returns 404 when another user requests the booking", async () => {
      await findOneRequest(otherUser).expect(404);
    });
  });

  describe(`${BOOKING_URL}/:id/cancel (POST)`, () => {
    it("returns 404 when another user tries to cancel the booking", async () => {
      await cancelRequest(otherUser).expect(404);
      const booking = await getBooking();

      expect(booking.status).toBe(BookingStatus.PENDING);
    });

    it("cancels the owner's booking", async () => {
      const { body } = await cancelRequest(owner).expect(200);
      const booking = await getBooking();

      expect(body.status).toBe(BookingStatus.CANCELLED);
      expect(booking.status).toBe(BookingStatus.CANCELLED);
    });

    it("rejects cancelling an already cancelled booking", async () => {
      await cancelRequest(owner).expect(400);
    });

    it("rejects cancelling a booking that has already started", async () => {
      const { id } = await seedBooking(BookingStatus.CONFIRMED, PAST_DATE, FUTURE_DATE);

      await cancelRequest(owner, id).expect(400);
      const booking = await getBooking(id);

      expect(booking.status).toBe(BookingStatus.CONFIRMED);
    });
  });

  describe(`${BOOKING_URL}/:id (PATCH)`, () => {
    beforeAll(async () => {
      // Creates a fresh PENDING booking for the owner
      const createBookingData: CreateBookingDto = { from: FUTURE_DATE, to: SECOND_FUTURE_DATE, serviceId };
      const { body } = await createRequest(owner).send(createBookingData).expect(201);

      bookingId = body.id;
    });

    it("lets a manager update the booking", async () => {
      const updateBookingData: UpdateBookingDto = { to: SECOND_FUTURE_DATE };
      await updateRequest(manager).send(updateBookingData).expect(200);
      const booking = await getBooking();

      expect(booking.to.toISOString()).toBe(SECOND_FUTURE_DATE.toISOString());
    });

    it("rejects an update from the owner (regular user)", async () => {
      const updateBookingData: UpdateBookingDto = { status: BookingStatus.CONFIRMED };
      await updateRequest(owner).send(updateBookingData).expect(403);
      const booking = await getBooking();

      expect(booking.status).toBe(BookingStatus.PENDING);
    });

    it("rejects a start date in the past", async () => {
      const updateBookingData: UpdateBookingDto = { from: PAST_DATE };
      await updateRequest(manager).send(updateBookingData).expect(400);
      const booking = await getBooking();

      expect(booking.from.toISOString()).toBe(FUTURE_DATE.toISOString());
    });

    it("rejects an invalid status transition", async () => {
      const updateBookingData: UpdateBookingDto = { status: BookingStatus.COMPLETED };
      await updateRequest(manager).send(updateBookingData).expect(400);
      const booking = await getBooking();

      expect(booking.status).toBe(BookingStatus.PENDING);
    });

    it("confirms and reschedules a pending booking", async () => {
      const updateBookingData: UpdateBookingDto = {
        status: BookingStatus.CONFIRMED,
        from: SECOND_FUTURE_DATE,
        to: THIRD_FUTURE_DATE
      };
      await updateRequest(manager).send(updateBookingData).expect(200);
      const booking = await getBooking();

      expect(booking.status).toBe(BookingStatus.CONFIRMED);
      expect(booking.from.toISOString()).toBe(SECOND_FUTURE_DATE.toISOString());
      expect(booking.to.toISOString()).toBe(THIRD_FUTURE_DATE.toISOString());
    });

    it("rejects confirming a booking that has already started", async () => {
      const { id } = await seedBooking(BookingStatus.PENDING, PAST_DATE, FUTURE_DATE);

      const updateBookingData: UpdateBookingDto = { status: BookingStatus.CONFIRMED };
      await updateRequest(manager, id).send(updateBookingData).expect(400);
      const booking = await getBooking(id);

      expect(booking.status).toBe(BookingStatus.PENDING);
    });

    it("rejects completing a booking before it ends", async () => {
      const { id } = await seedBooking(BookingStatus.CONFIRMED, PAST_DATE, FUTURE_DATE);

      const updateBookingData: UpdateBookingDto = { status: BookingStatus.COMPLETED };
      await updateRequest(manager, id).send(updateBookingData).expect(400);
      const booking = await getBooking(id);

      expect(booking.status).toBe(BookingStatus.CONFIRMED);
    });

    it("completes a booking after it ends", async () => {
      const { id } = await seedBooking(BookingStatus.CONFIRMED, SECOND_PAST_DATE, PAST_DATE);

      const updateBookingData: UpdateBookingDto = { status: BookingStatus.COMPLETED };
      await updateRequest(manager, id).send(updateBookingData).expect(200);
      const booking = await getBooking(id);

      expect(booking.status).toBe(BookingStatus.COMPLETED);
    });

    it("marks a started booking as no-show", async () => {
      const { id } = await seedBooking(BookingStatus.CONFIRMED, PAST_DATE, FUTURE_DATE);

      const updateBookingData: UpdateBookingDto = { status: BookingStatus.NO_SHOW };
      await updateRequest(manager, id).send(updateBookingData).expect(200);
      const booking = await getBooking(id);

      expect(booking.status).toBe(BookingStatus.NO_SHOW);
    });

    it("rejects rescheduling a finished booking", async () => {
      const { id } = await seedBooking(BookingStatus.COMPLETED, SECOND_PAST_DATE, PAST_DATE);

      const updateBookingData: UpdateBookingDto = { from: FUTURE_DATE, to: SECOND_FUTURE_DATE };
      await updateRequest(manager, id).send(updateBookingData).expect(400);
      const booking = await getBooking(id);

      expect(booking.from.toISOString()).toBe(SECOND_PAST_DATE.toISOString());
      expect(booking.to.toISOString()).toBe(PAST_DATE.toISOString());
    });
  });

  describe(`${BOOKING_URL}/:id (DELETE)`, () => {
    it("rejects the owner from deleting the booking", async () => {
      await deleteRequest(owner).expect(403);
    });

    it("rejects a manager from deleting the booking", async () => {
      await deleteRequest(manager).expect(403);
    });

    it("lets an admin delete the booking", async () => {
      const { body } = await deleteRequest(admin).expect(200);
      const booking = await getBooking();

      expect(body.id).toBe(bookingId);
      expect(booking).toBeNull();
    });
  });

  afterAll(async () => {
    // Deleting the users and the service also removes any remaining bookings
    await prismaService.user.deleteMany({ where: { id: { in: [owner.id, otherUser.id, manager.id, admin.id] } } });
    await prismaService.service.deleteMany({ where: { id: serviceId } });

    await app.close();
  });
});
