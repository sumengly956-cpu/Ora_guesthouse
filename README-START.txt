HOW TO RUN (UI only, no backend needed)

Already have the project running? Replace only the "src" folder:
  1. Stop the server (Ctrl + C in its terminal).
  2. Copy "src" from this zip over your own "src" (replace all).
     Do NOT move index.html: it stays next to package.json, never inside src.
  3. npm run dev
  4. Open http://localhost:5173 in Chrome, then Ctrl + Shift + R.

Fresh start:  npm install   then   npm run dev

Demo accounts
  Guest: guest@demo.com / guest123
  Staff: staff@demo.com / staff123  (also staff2@demo.com / staff123)
  Admin: admin@demo.com / admin123

Cash payment flow
  Staff: Staff area > Bookings > Take cash > receipt > Cash payments > Hand over cash
  Admin: Admin > Cash payments > count the handover > Confirm count

Payment methods when a guest books (new)
  The booking window asks how the guest will pay:
    Pay now by card / Cash at check-in / Cash deposit first (deposit = price of the first night)
  Card checkout is a DEMO: no money is taken. It has a live card preview, card validation,
  an optional bank code step and a receipt. A card booking is confirmed straight away.
  Test cards (any future expiry, any code):
    4242 4242 4242 4242   Visa, works
    5555 5555 5555 4444   Mastercard, works
    4000 0000 0000 3220   asks for a bank code: 123456
    4000 0000 0000 0002   declined
    4000 0000 0000 9995   insufficient funds
  Only the card brand and last 4 digits are saved, never the full number or security code.
  Admin > Cash payments looks exactly as before. Card payments are shown in their own
  "Card payments" section at the bottom of that tab, only once a guest has paid by card.
  The cash figures and the staff handovers only count cash.
  Card payments cannot be voided. Cancelling a card booking refunds the card automatically.
  A guest can cancel a card-paid booking themselves; cash-paid bookings still need the guesthouse.
  For a real website use a payment provider (for example Stripe Elements) and never send card
  numbers to your own server.

If you see "Cannot read properties of undefined (reading 'filter')"
  Your browser still holds data saved by an older copy of the project on the same address.
  This version now notices that and starts again with the sample data by itself. Press Ctrl + Shift + R.

Guests in the hotel (new)
  Admin and staff: Admin area > "Guests in hotel". Shows confirmed bookings only, in four lists:
  Staying now (in a room tonight), Arriving today, Leaving today, Coming up (next 7 days).
  Each row has the room, dates ("Night 2 of 3"), number of people, phone and whether they still owe money.
  A pending booking is not a guest yet: confirm it in the Bookings tab and it appears here.


Front desk + housekeeping workflow (new)
  Admin / Staff > Front desk:
    - Find confirmed online reservations due to arrive and check the guest in.
    - Register walk-in guests with name, ID/passport, contact details, room and check-out date.
    - Collect a final cash payment from an in-house guest and view the receipt.
    - Check the guest out. The room changes to CLEANING and a housekeeping task is created.
  Admin / Staff > Housekeeping:
    - Open the task created after check-out, start cleaning and record notes.
    - Report damage or maintenance; the room changes to MAINTENANCE and is blocked from booking.
    - After maintenance is resolved, resume cleaning and mark the room ready.
    - Completing the task changes the room to AVAILABLE.
  Booking status, stay status, payment status and room status are stored separately.
  Existing browser demo data is migrated in place to add the new workflow fields.

Hotel setup (new): the six pages from the database diagram
  Admin only: Admin area > "Hotel setup". Six sections, all with add / edit / delete:
    Hotel                 hotel details and check-in / check-out times
    Room types            capacity, bed type, amenities (comma separated)
    Rooms                 room number, floor, hotel, room type, status; filters
    Rate plans            price per night for a room type and a date range
    Discounts             code, type, value, validity, limits
    Discount room types   tick which room types each discount applies to, then Save
  Rules (enforced in src/services/hotelSetupService.js):
    - Required fields, positive numbers, "valid to" not before "valid from".
    - Percentage discounts cannot be above 100. The maximum amount is only for percentages.
    - Unique: hotel name, room type name, room number per hotel, discount code.
    - Rate plan dates of the same room type cannot overlap.
    - Cannot delete: a hotel with rooms or discounts, a room type used by rooms, rate plans
      or discounts, an occupied room, a discount that was already used.
      Deleting a discount also removes its room type links.
  After every successful add / edit / delete / save the page reloads its data by itself and
  shows a green message. The Profile page now reloads after saving too.
  The older "Rooms" tab (rooms guests book online) is separate and unchanged. The new
  "Rooms" inside Hotel setup are the physical rooms from the diagram.
  Allowed values for room status, bed type and discount type are in src/data/setupEnums.js.
  Existing browser data gets the new tables automatically (no reset needed).
  Going live: set USE_MOCK=false in src/config.js. Each function in hotelSetupService.js
  has its REST path next to the mock code (/hotels, /room-types, /hotel-rooms, /rate-plans,
  /discounts, /discount-room-types, PUT /discounts/{id}/room-types).

Important scope note
  This is still the existing browser-only demo (USE_MOCK=true). Data is stored in localStorage,
  not in a secure shared server database. The new real-backend endpoint paths are placeholders
  in the services and must be implemented with server-side role checks before deployment.
  The existing project stores inventory as rooms, not individual beds, so assignment is currently
  at room level. A bed-level hostel needs a bed inventory and bed assignment model added.

To run the updated project
  npm install
  npm run dev


Database flow screens (new): roles, guests, reservations
  Admin area gets three new tabs, all running on the browser demo data (USE_MOCK = true):
    Reservations     (admin + staff)  tables bookings, booking_rooms, discount_usage
    Guest records    (admin + staff)  table guests (only admin can delete)
    Access control   (admin only)     tables roles, permissions, role_permissions, user_roles
  Reservations:
    New reservation: hotel, dates, adults/children, guest (existing or new), one or more rooms.
      Each night is priced from the rate plan that covers that night. Only free rooms are offered
      (maintenance rooms and rooms already booked for those dates are hidden).
      Optional discount code, checked for: hotel, valid dates, minimum nights, max advance days,
      room types it applies to, usage limit per guest. Percentage discounts respect the maximum amount.
      "Check price" shows subtotal, discount and total before saving.
    Check in (on or after the arrival date, room must be Available) -> room becomes Occupied.
    Check out -> room becomes Cleaning and is released. Set it back to Available in Hotel setup > Rooms.
    Cancel (reason required) -> rooms released, discount use given back (discount_usage.released, usedCount - 1).
  Access control:
    Roles: tick permissions per role. System roles (ADMIN, STAFF, USER) cannot be renamed or deleted.
    Permissions: add your own; system ones are protected.
    User roles: give an account one or more roles. The login level (ADMIN / STAFF / USER) follows the highest.
  Rules live in src/services/flowRules.js and flowService.js (REST paths are in the comments).
  Existing browser data gets the new tables automatically (no reset needed).
  The older "Bookings", "Guests in hotel", "Front desk" and "Rooms" tabs still use the old flat booking
  model and are NOT connected to the new Reservations. Both work side by side for now.
