# Email templates

Table layout, inline styles only, no external CSS or images. Replace every `{{placeholder}}` before sending.
These are files only: nothing in the site sends them yet.

| File | Subject |
|---|---|
| `login-otp.html` | Your Ishavya login code |
| `order-confirmation.html` | Order {{order_id}} confirmed |
| `order-shipped.html` | Your order {{order_id}} has shipped |
| `booking-confirmation.html` | Booking confirmed: {{booking_title}} |
| `booking-reminder.html` | Reminder: {{booking_title}} at {{booking_time}} |

`order-confirmation.html`: repeat the marked item block once per item. HTML-escape all user-supplied values (name, address, sankalp).
