# Part 1: What do I do first?

**Name:**

## The three questions

When I first opened the screen, every row looked the same, so the late and blocked work was hard to spot. I asked myself what someone opening it at 10 am would need to know first. I ended up with three questions:

1. What's late? (past due and not done)
2. What's stuck? (blocked, or waiting on a client)
3. What's due this week?

Each one is a card at the top of the page with a count. Tap a card and the list below shows only those items. As of 20 Nov (the date in the data file) it's Late 10, Stuck 8 and Due this week 16. Each item only counts in one group. If something is late and blocked, it shows under Late, which is why Stuck is 8 and not 12. Everything adds up to 50.

## What I removed

- The nav links for Shoots, Post, Deliveries, Admin and Hiring. None of them go anywhere, so they were just clutter. The sidebar only has clients now, and those work as filters.
- The Client, Brand and Type columns as separate columns. Client and brand sit under the title, with type after them. That freed up a lot of width.
- The ID as a big column. It's still on every row in small grey text, so you can still find an item by its ID.

## What I grouped and moved

- Rows are grouped under Late, Stuck, Due this week and Later, in that order.
- Done items go into one collapsed section at the bottom.
- Late rows have a red bar on the left and show how many days late they are.
- Blocked used to look the same as in progress. Now every status has its own shape and colour, and blocked is a square.
- Owners show as initials. Hovering shows the full name, and the owner filter uses names.
- Priority stayed as its own column, because urgent work matters no matter which group it's in.

## Why

I wanted the answer to each question to be obvious without reading. The counts go at the top, the matching rows go right below, and the most overdue work comes first. Collapsing done work means the page is mostly open work instead of 50 rows that all look the same. I also checked it at five times the data. On a phone, each row becomes a stacked card so nothing gets squashed.

## Data

I didn't add any fields to the data. Everything is worked out from status, due date and priority. Dates are measured from the "today" value in the file, not from my computer's clock.

## AI tools

I wrote most of the logic myself. I used Claude mainly for the CSS and for the parts that took trial and error, like layout and styling adjustments. I ran the page, checked the three states, the filters, the phone layout and the dark theme, and kept adjusting until everything behaved the way I wanted.
