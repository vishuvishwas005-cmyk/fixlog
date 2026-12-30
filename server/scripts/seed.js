// Adds 8 sample bugs. It never deletes or changes bugs that already exist.
// Run it with: npm run seed
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import Bug from '../src/models/Bug.js';

const HOUR = 60 * 60 * 1000;

// addedHoursAgo and fixHours give the bugs realistic dates.
const samples = [
  {
    title: 'Add to cart button shows 404',
    description: 'Clicking "Add to cart" on any product opens a "page not found" error.',
    project: 'Salon website',
    severity: 'Critical',
    owner: 'Ravi',
    status: 'Resolved',
    cause: 'The button linked to /carts, but the page is /cart',
    fix: 'Changed the link to /cart and clicked through every product page',
    addedHoursAgo: 240,
    fixHours: 5,
  },
  {
    title: 'Booking date is saved one day early',
    description: 'A booking made for the 12th appears as the 11th in the admin list.',
    project: 'Salon website',
    severity: 'High',
    owner: 'Asha',
    status: 'Resolved',
    cause: 'The date was changed to UTC time before saving',
    fix: 'Saved the date as plain text (YYYY-MM-DD) without a time',
    addedHoursAgo: 400,
    fixHours: 30,
  },
  {
    title: 'Contact form sends the email twice',
    description: 'The owner receives two copies of every message.',
    project: 'Cafe website',
    severity: 'Medium',
    owner: 'Meena',
    status: 'Resolved',
    cause: 'Users double-clicked because the button stayed active',
    fix: 'Disabled the button while the message is being sent',
    addedHoursAgo: 170,
    fixHours: 12,
  },
  {
    title: 'Menu covers the logo on small phones',
    description: 'On screens narrower than 360px the menu sits on top of the logo.',
    project: 'Cafe website',
    severity: 'Low',
    owner: 'John',
    status: 'Resolved',
    cause: 'The menu had a fixed width of 300px',
    fix: 'Used max-width and let the menu wrap to a second line',
    addedHoursAgo: 120,
    fixHours: 3,
  },
  {
    title: 'Payment page stops at the last step',
    description: 'After entering the card, the page keeps loading and no order is created.',
    project: 'Book shop',
    severity: 'Critical',
    owner: 'Meena',
    status: 'Open',
    addedHoursAgo: 6,
  },
  {
    title: 'Login fails after a password change',
    description: 'The new password is refused until the user waits a few minutes.',
    project: 'Book shop',
    severity: 'High',
    owner: 'Asha',
    status: 'In Progress',
    addedHoursAgo: 26,
  },
  {
    title: 'Search is slow with long words',
    description: 'Searching for a long book name takes about 8 seconds.',
    project: 'Book shop',
    severity: 'Medium',
    owner: 'Ravi',
    status: 'Open',
    addedHoursAgo: 50,
  },
  {
    title: 'Footer shows last year',
    description: 'The copyright line at the bottom still shows the old year.',
    project: 'Cafe website',
    severity: 'Low',
    owner: 'John',
    status: 'Open',
    addedHoursAgo: 2,
  },
];

async function seed() {
  await connectDB();
  let added = 0;

  for (const { addedHoursAgo, fixHours, ...sample } of samples) {
    if (await Bug.exists({ title: sample.title })) continue;

    // Check the sample with the same rules as a real bug.
    const bug = new Bug(sample);
    await bug.validate();

    // Write it directly, because the model would replace our dates with today's date.
    const createdAt = new Date(Date.now() - addedHoursAgo * HOUR);
    const resolvedAt = fixHours ? new Date(createdAt.getTime() + fixHours * HOUR) : null;
    await Bug.collection.insertOne({
      ...bug.toObject(),
      createdAt,
      updatedAt: resolvedAt ?? createdAt,
      resolvedAt,
    });
    added++;
  }

  console.log(`Added ${added} sample bugs. ${samples.length - added} were already there.`);
}

try {
  await seed();
} catch (error) {
  console.error('Could not add the sample bugs:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
