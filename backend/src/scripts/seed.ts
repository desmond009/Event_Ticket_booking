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
    email: process.env.ADMIN_EMAIL ?? "admin@eventhub.dev",
    password: process.env.ADMIN_PASSWORD ?? "Admin@12345",
    role: "admin" as const,
  },
  { name: "Demo User", email: "demo@eventhub.dev", password: "Demo@12345", role: "user" as const },
];

/** Returns an ISO date `days` from now at the given UTC hour, so sample events are always upcoming. */
const daysFromNow = (days: number, hourUtc: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, 0, 0, 0);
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
  { code: "NEON-NIGHTS", name: "Neon Nights: Synthwave Live", venue: "The Electric Ballroom, London", category: "concert", startsAt: daysFromNow(6, 20), price: 45, seatsAvailable: 320, description: "Retro-futuristic synth, lasers and a sea of neon. Doors open at 7pm." },
  { code: "DEVSUMMIT", name: "DevSummit: Engineering Futures", venue: "ExCeL Centre, London", category: "conference", startsAt: daysFromNow(14, 9), price: 299, seatsAvailable: 800, description: "Two days of talks on AI-assisted engineering, platform teams and testing culture." },
  { code: "DERBY-DAY", name: "North London Derby", venue: "National Stadium", category: "sports", startsAt: daysFromNow(9, 15), price: 85, seatsAvailable: 4, description: "The rivalry of the season. Very limited seats left!" },
  { code: "HAMLET-GLOBE", name: "Hamlet", venue: "The Globe Theatre", category: "theatre", startsAt: daysFromNow(3, 19), price: 38.5, seatsAvailable: 120, description: "Shakespeare's tragedy, staged in the round under the open sky." },
  { code: "LAUGH-RIOT", name: "Laugh Riot: Stand-up Showcase", venue: "The Comedy Store", category: "comedy", startsAt: daysFromNow(5, 21), price: 22, seatsAvailable: 0, description: "Five rising comics, one mic. Currently sold out — check back for released seats." },
  { code: "SUMMER-SOUND", name: "Summer Sound Festival", venue: "Victoria Park", category: "festival", startsAt: daysFromNow(30, 12), price: 120, seatsAvailable: 5000, description: "Three stages, forty artists, street food and sunshine (hopefully)." },
  { code: "JAZZ-CELLAR", name: "Midnight Jazz Cellar", venue: "Ronnie's Basement", category: "concert", startsAt: daysFromNow(2, 23), price: 30, seatsAvailable: 60, description: "Late-night improvised jazz in an intimate candlelit cellar." },
  { code: "AI-FORUM", name: "Responsible AI Forum", venue: "The British Library", category: "conference", startsAt: daysFromNow(21, 10), price: 0, seatsAvailable: 150, description: "A free half-day forum on building trustworthy AI products." },
  { code: "TENNIS-FINAL", name: "City Open: Finals Day", venue: "Riverside Tennis Club", category: "sports", startsAt: daysFromNow(12, 13), price: 65, seatsAvailable: 900, description: "Watch the singles and doubles finals from centre court." },
  { code: "PHANTOM", name: "The Phantom of the Opera", venue: "Her Majesty's Theatre", category: "theatre", startsAt: daysFromNow(18, 19), price: 79.99, seatsAvailable: 240, description: "The legendary musical returns with a brand-new production." },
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
