# Design QA — final

Reference: /var/folders/b1/2rdsf2xn43z0zttf0mb91xjh0000gn/T/codex-clipboard-03719d0f-56cb-4ac6-82f1-2138ca4e1596.png

Final captures: qa/owner-final.jpg (desktop 1440 CSS px), qa/mobile-final.jpg (390 CSS px booking form), qa/weekend-readonly.jpg (requester permissions).

The source is style guidance, adapted from sports reservations to Chinese design work. The narrow white icon rail, light gray shell, pill controls, charcoal actions, pastel schedule blocks and right details panel are preserved. Seven days and two daily slots reflect the requested workflow. Narrow cards wrap titles; full names are available in details. No portrait data was invented. Heading contrast was corrected from inherited gray to near-black.

Verified with two browser origins sharing a local SQLite database: requester reserves a custom project; owner sees it automatically, adds today’s own task, edits its content and progress; requester sees changes read-only; owner reschedules an external request; requester sees new date and withdraws within the permitted window. Date input compatibility was fixed and rechecked. Owner created a Saturday task; requester sees it but has no editing controls, and vacant weekends explicitly say not open for reservation.

At 390 px the document width equals viewport width, the booking form fits, and the weekly board scrolls internally. At 1440 px seven-day headings and two-slot grid remain aligned. No browser console errors in the final desktop view. Ten server/domain tests pass, including concurrent capacity, one-hour cutoff, ownership, weekend authorization, and stable ticket numbers after rescheduling.

Cloud deployment validation is separate: prior production navigation was blocked by network/Cloudflare, so local verification does not claim a production login test.

User annotation follow-up: card header arrows now reserve a fixed 14 px, project labels shrink independently. DOM checks confirm no overlap and containment for long project labels. Removed live-data/sync text and manual refresh/mine filter strip as requested; background refresh is unchanged.

final result: passed
