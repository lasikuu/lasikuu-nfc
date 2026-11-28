# Manual test cases

These cases need a physical NFC tag, real phones, or a network vantage point (Kyoto) that no test
runner here controls. Results for 22 to 24 are recorded in the pull request. Automated coverage of
the other criteria is in `tests/local/` (`node --test tests/local/`) and `tests/deployed/`
(`node --test tests/deployed/`, run only against a live deployment).

Never write the tag password into this repository, into a pull request, or into a command line
history that is synced anywhere. It lives in Marko's password manager only.

## M-18a: Kyoto latency (criterion 18, first half)

Why not automated: the measurement is only meaningful from Marko's connection in Kyoto. A CI runner
or this development host measures a different network path.

Preconditions:

- The site is deployed and criterion 14 passes.
- The machine is on Marko's normal Kyoto connection, not a VPN.
- `curl` and `awk` are installed.

Steps:

1. Run the loop below. Each `curl` invocation opens a new connection, so DNS, TCP and TLS are paid on every run.

   ```sh
   for i in $(seq 10); do
     curl -s -o /dev/null -w '%{time_starttransfer}\n' https://tap.lasikuu.jp/
   done | sort -n | awk '{ a[NR] = $1 } END { print (NR % 2 ? a[(NR + 1) / 2] : (a[NR / 2] + a[NR / 2 + 1]) / 2) }'
   ```

2. Record the printed median and, for the record, the ten individual values.

Expected result: the median is at most `0.200` (seconds).

## M-18b: Las Vegas comparison with Globalping (criterion 18, second half)

Why not automated: it depends on a third-party measurement network, on which probes happen to be
online in Las Vegas at that moment, and on the Helsinki server's current latency. The outcome is not
deterministic, and a repeatable test would need those probes pinned. The unauthenticated API allows 250
tests per hour; one run of this case costs about 20 (each probe counts as one test).

Preconditions:

- The site is deployed and criterion 14 passes.
- `curl` and `jq` are installed. No Globalping account is needed.

Request shape (from the API specification at `https://api.globalping.io/v1/spec.yaml`):

- `target` is a hostname, not a URL. The path goes in `measurementOptions.request.path`.
- The HTTP method defaults to `HEAD`, so `method` must be set to `GET`.
- `locations` is either an array of location objects or the ID string of an earlier measurement.
- The timing to compare is `results[].result.timings.total`, in milliseconds.

Steps:

1. Create the Las Vegas measurement for the tap page.

   ```sh
   curl -sS -X POST https://api.globalping.io/v1/measurements \
     -H 'content-type: application/json' \
     -d '{
       "type": "http",
       "target": "tap.lasikuu.jp",
       "locations": [{ "magic": "Las Vegas" }],
       "limit": 10,
       "measurementOptions": { "request": { "method": "GET", "path": "/" } }
     }'
   ```

   The response is `202` with `{"id": "<TAP_ID>", "probesCount": N}`.

2. If `probesCount` is below 3, discard it and repeat step 1 with `"locations": [{ "magic": "Nevada" }]`. If
   that is still below 3, repeat with `"locations": [{ "magic": "California" }]`. Use the first location that
   returns at least 3 probes. (The API documentation recommends `US-NV` for the Nevada state filter; use it
   if `Nevada` matches something other than the state.)
3. Create the comparison measurement on the same probes by passing the first measurement's ID as `locations`.

   ```sh
   curl -sS -X POST https://api.globalping.io/v1/measurements \
     -H 'content-type: application/json' \
     -d '{
       "type": "http",
       "target": "lasikuu.jp",
       "locations": "<TAP_ID>",
       "measurementOptions": { "request": { "method": "GET", "path": "/robots.txt" } }
     }'
   ```

   The response is `202` with `{"id": "<HELSINKI_ID>", "probesCount": N}`. `probesCount` must equal the first
   measurement's. A `422` means the first measurement has expired; start again from step 1.
4. Poll each measurement until `status` is `finished`. Wait 500 ms after each response, and never poll one
   measurement more than twice per second.

   ```sh
   curl -sS https://api.globalping.io/v1/measurements/<ID> | jq '.status, .probesCount'
   ```

5. Compute the median `timings.total` of each measurement, ignoring probes whose result did not finish.

   ```sh
   curl -sS https://api.globalping.io/v1/measurements/<ID> | jq '
     [.results[] | select(.result.status == "finished" and .result.timings.total != null) | .result.timings.total]
     | sort
     | if length == 0 then null
       elif length % 2 == 1 then .[length / 2 | floor]
       else (.[length / 2 - 1] + .[length / 2]) / 2 end'
   ```

6. Subtract the tap median from the Helsinki median and record both medians, the probe locations and
   both measurement IDs.

Expected result: the median `timings.total` for `tap.lasikuu.jp` is at least 150 ms lower than for
`lasikuu.jp/robots.txt` on the same probes. If it is not, the proposal's decision review applies
(Option B wins).

## M-21: Save contact on real phones (criterion 21)

Why not automated: the contact import sheet is an iOS Safari system UI and the download offer is an
Android Chrome and contacts-app flow. Neither can be driven or observed from a headless browser. The
`Content-Type` and `Content-Disposition` headers that decide the behaviour are covered by `tests/deployed/`.

Preconditions:

- The site is deployed with `_headers` active (criteria 16 and 17 pass).
- iPhone 16 on iOS 27.0.1 with Safari, and Pixel 9 Pro XL with Chrome.
- Neither phone already holds a contact named Marko Leinikka (delete it first, or the import sheet
  offers to merge instead of add).

Steps on the iPhone:

1. Open `https://tap.lasikuu.jp/` in Safari.
2. Tap the "Save contact" button.
3. Observe what appears.

Steps on the Pixel:

1. Open `https://tap.lasikuu.jp/` in Chrome.
2. Tap the "Save contact" button.
3. Open the downloaded `marko-leinikka.vcf` from the download notification or the Files app.
4. Observe what the contacts app offers.

Expected result: on the iPhone the contact import sheet opens showing Marko Leinikka and LASIKUU, with
no download prompt. On the Pixel the `.vcf` downloads, and opening it offers to add the contact. The
LinkedIn and GitHub profiles may be missing on Android; that is accepted.

While on the page, on both phones:

1. Press and hold a Reach row (for example LinkedIn), then release outside it so it does not navigate.
2. Do the same on "Save contact".
3. Let the moon's entrance finish, then watch it for ten seconds.

Expected result: each press shows the pressed style (the row's value or the button lightens) with no grey
tap-highlight box; after returning from a link no row stays highlighted; the moon rises once with no stars
showing through it, then breathes slowly. With Reduce Motion on (iOS Accessibility), the moon is still.
If the pressed style does not show on iOS, the page still works; record it.

## M-22: Tag content (criterion 22)

Why not automated: it reads a physical NTAG215 sticker through a phone's NFC radio.

Preconditions:

- The card-holder tag has been written (Delivery order step 2).
- A phone with NFC Tools installed.

Steps:

1. In NFC Tools, open the Read tab and hold the phone to the tag on the cloth holder.
2. Count the records and note the type and value of each.

Expected result: exactly one NDEF record, of type URI, with value `https://tap.lasikuu.jp/`.

## M-23: Tap behaviour on real phones (criterion 23)

Why not automated: iPhone background tag reading and Android tag dispatch are operating-system
behaviours that need a real device, a real tag and real radio coupling through the holder.

Preconditions:

- M-22 passes.
- The tag is on the cloth holder, the way it will be carried.
- iPhone 16 on iOS 27.0.1 with the screen on and unlocked, with neither the camera nor Wallet open.
- Pixel 9 Pro XL unlocked with NFC on.

Steps on the iPhone:

1. Hold the top of the iPhone to the tag on the holder.
2. Observe the notification, then tap it.

Steps on the Pixel:

1. Hold the back of the Pixel to the tag on the holder.
2. Observe what opens.

Expected result: on the iPhone a notification for `tap.lasikuu.jp` appears, and tapping it opens
`https://tap.lasikuu.jp/` in Safari. On the Pixel `https://tap.lasikuu.jp/` opens in the default
browser. If a read fails, move the sticker or use a different holder; the proposal says no design
change is needed.

## M-24: Tag write protection and rewrite (criterion 24)

Why not automated: it exercises the NTAG215 write protection of a physical tag, which needs the tag in
hand, NFC Tools, and the secret kept in Marko's password manager.

The repository-wide check that no password assignment appears in any file is automated
(`tests/local/docs.test.mjs`, "no NFC tag password in the repository"). What remains manual is the
behaviour of the tag itself.

Preconditions:

- The card-holder tag is written and protected.
- A phone with NFC Tools; the tag password available from the password manager.
- A spare moment: the rewrite steps remove and restore the protection, so do not run this while the
  tag is in someone else's hands.

Steps:

1. Without entering the password, read the tag in NFC Tools. Expected: the read succeeds.
2. Without entering the password, try to write a different URL record. Expected: the write fails.
3. Rewrite procedure:
   1. Other, Remove password (enter the password).
   2. Write the URL record `https://tap.lasikuu.jp/` and read it back.
   3. Other, Set password again.
   4. Try to write without the password. Expected: it fails.
4. Repeat M-22.
5. Confirm "Lock tag" was never used, and that the attempt limit is still disabled.

Expected result: reading works without the password, writing without it fails, the rewrite procedure
succeeds, afterwards M-22 holds and an unauthenticated write fails again. The record shows the result
and the date in the pull request, without the password.
