/**
 * Seeds an admin account, a demo user and a set of upcoming sample events.
 * Safe to run repeatedly: existing users/event codes are skipped.
 *
 *   npm run seed
 */
import "dotenv/config";
import { loadConfig } from "../config";
import { openDatabase } from "../db/database";
import { SystemClock } from "../domain/clock";
import type { EventCategory } from "../domain/event";
import { EventRepository } from "../repositories/eventRepository";
import { UserRepository } from "../repositories/userRepository";
import { EventService } from "../services/eventService";
import { hashPassword } from "../services/passwordHasher";

const config = loadConfig(process.env);
const db = openDatabase(config.databaseFile);
const users = new UserRepository(db);
const events = new EventRepository(db);
const eventService = new EventService(events, new SystemClock());

const accounts = [
  {
    name: "Admin",
    email: process.env.ADMIN_EMAIL ?? "admin@ticketstub.in",
    password: process.env.ADMIN_PASSWORD ?? "Admin@12345",
    role: "admin" as const,
  },
  { name: "Aarav Mehta", email: "demo@ticketstub.in", password: "Demo@12345", role: "user" as const },
];

/** Returns an ISO date `days` from now at the given local hour, so sample events are always upcoming. */
const daysFromNow = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const sampleEvents: {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
}[] = [
  { code: "SUFI-NIGHTS", name: "Sufi Nights: Qawwali Under the Stars", venue: "Purana Qila, New Delhi", category: "concert", startsAt: daysFromNow(6, 19), price: 1499, seatsAvailable: 400, description: "An open-air evening of qawwali and Sufi poetry against the walls of the old fort." },
  { code: "BOLLY-BEATS", name: "Bollywood Beats Live", venue: "NSCI Dome, Mumbai", category: "concert", startsAt: daysFromNow(14, 20), price: 2499, seatsAvailable: 1200, description: "Three hours of chartbusters from the 90s to today, with a live band and dancers." },
  { code: "T20-SHOWDOWN", name: "T20 Showdown: Mumbai vs Chennai", venue: "Wankhede Stadium, Mumbai", category: "sports", startsAt: daysFromNow(9, 19), price: 1200, seatsAvailable: 4, description: "The rivalry of the season under the lights. Very limited seats left!" },
  { code: "ANDHA-YUG", name: "Andha Yug", venue: "Prithvi Theatre, Mumbai", category: "theatre", startsAt: daysFromNow(3, 19), price: 600, seatsAvailable: 120, description: "Dharamvir Bharati's classic Hindi verse play, set on the last day of the Mahabharata war." },
  { code: "HINGLISH-STANDUP", name: "Hinglish Stand-up Night", venue: "Canvas Laugh Club, Mumbai", category: "comedy", startsAt: daysFromNow(5, 21), price: 499, seatsAvailable: 0, description: "Five rising comics, one mic. Currently sold out. Check back for released seats." },
  { code: "GOA-WINTER-BEATS", name: "Goa Winter Beats Festival", venue: "Vagator Beach, Goa", category: "festival", startsAt: daysFromNow(30, 16), price: 3500, seatsAvailable: 5000, description: "Three stages, forty artists, beach shacks and sunsets." },
  { code: "MARGAZHI", name: "Margazhi Carnatic Evening", venue: "The Music Academy, Chennai", category: "concert", startsAt: daysFromNow(2, 18), price: 0, seatsAvailable: 150, description: "A free vocal and veena recital for the December music season." },
  { code: "DEVFEST-BLR", name: "DevFest Bengaluru: Building with AI", venue: "Bangalore International Exhibition Centre", category: "conference", startsAt: daysFromNow(21, 10), price: 2999, seatsAvailable: 800, description: "A full day of talks on AI-assisted engineering, platform teams and testing culture." },
  { code: "KOLKATA-DERBY", name: "Kolkata Derby", venue: "Salt Lake Stadium, Kolkata", category: "sports", startsAt: daysFromNow(12, 19), price: 350, seatsAvailable: 900, description: "Football's fiercest rivalry in India, with 60,000 voices behind it." },
  { code: "TUGHLAQ", name: "Tughlaq", venue: "Ranga Shankara, Bengaluru", category: "theatre", startsAt: daysFromNow(18, 19), price: 450, seatsAvailable: 240, description: "Girish Karnad's landmark play about an idealist sultan, in a new staging." },
];

async function seed() {
  for (const account of accounts) {
    if (users.findByEmail(account.email)) continue;
    users.create({ ...account, passwordHash: await hashPassword(account.password) });
    console.log(`Created ${account.role}: ${account.email} / ${account.password}`);
  }
  for (const event of sampleEvents) {
    if (events.findByCode(event.code)) continue;
    eventService.create(event);
    console.log(`Created event ${event.code}`);
  }
  console.log("Seeding complete.");
}

seed();
