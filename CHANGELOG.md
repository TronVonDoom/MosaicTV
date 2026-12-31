# Changelog

## 1.2.3 — Clean changeovers (2026-12-30)

(1.2.2 was tagged but never published: a test failed on the build machines.)

- **No more freeze after a file whose sound runs long.** Some files' sound
  goes on after their picture ends, most by a second or two. The channel
  counted only the picture, so whatever aired next started before the old
  sound was over, and a TV stopped at the change until its clock caught up:
  1.9 seconds for a file 1.9 seconds out, twice if a station ident filled the
  gap. A program now ends with its picture, sound and all, and the ident
  covers what's left of its slot. One whose sound ran on for most of a minute
  used to hold up the encoder until it was stopped and tried again; that
  goes too.
- **A TV's own log, on the server.** When a TV's picture stalls or its sound
  wanders, the player's side of the story was on the TV, out of reach without
  plugging a computer into it, and gone with its next restart. A player can
  now send its log lines in (`POST /api/logs/device`), and they land in the
  server's own log beside the stream they were watching: Settings → Activity
  has a **Devices** source, and each TV's name is in the stream filter. A
  TV's clock being off is allowed for. Devices' lines have room of their own,
  so they never push out the server's, and a TV that talks too much is cut off
  for the hour. With sign-in on, only a device that's let in can send any.

## 1.2.1 — Every frame (2026-11-02)

- **Channels stream at their profile's frame rate.** Every channel was going
  out at 25 frames a second, whatever its encoding profile said. The
  pictures were built at the profile's rate, but ffmpeg's HLS output never
  heard it, fell back to 25 and dropped frames to fit: one in six on a
  30 fps channel, a small, steady stutter most visible on camera pans and
  fast cartoon motion, and more than half on a 60 fps one. Each encode now
  names its frame rate, so a 30 fps channel sends all 30. Sound and picture
  timing are unchanged.

## 1.2.0 — Watch while you browse (2026-11-01)

- **A mini player.** Leave TV mode — Esc, or the back arrow — and the channel
  keeps playing in a small card in the corner of the page you go back to, so
  you can look round the Guide, the Library or a channel's settings while
  it's on. It's the same stream, so it carries on without a pause. Under the
  picture: the channel, what's on and how long is left, and buttons for
  channel down and up, mute, bigger or smaller, pop out, TV mode, and × to
  stop watching. Tap the picture to go back to TV mode; drag the card to any
  corner and it stays there next time.
- **Start one from the Guide.** A new button beside **Watch** in Up next, and
  one in the corner of the live picture, play the channel in the corner
  instead of full screen. Press it again to stop.
- **Picture in picture while you browse.** Popping the channel out into the
  browser's own small window (from TV mode, or the mini player's pop-out
  button) no longer needs TV mode left open: use the rest of MosaicTV in the
  tab while it plays.
- Leaving TV mode while casting to a TV, or on a locked program, still stops
  the channel rather than moving it to the corner. A locked program that
  comes on while it's in the corner asks for the PIN there.
- Pages that never play a channel load a little lighter: the video player
  is fetched the first time a channel plays.

## 1.1.3 — Which block is on (2026-11-01)

- **The guide says which block is on.** The live picture at the top of the
  guide now shows the block on air beside the channel's logo: Adult Swim's
  logo over Cowboy Bebop, Toonami's over Dragon Ball Z. A block with no logo
  of its own, or the same logo as the channel, shows its name instead, and
  outside any block nothing extra shows. A show belongs to the block it
  starts in, as the logo in the corner of the stream does, so one that runs
  into a block still reads as part of the lineup before it.
- **A roomier Up next.** The panel beside the picture is wider, and Watch,
  Open channel and Copy stream URL sit on one row instead of the copy button
  wrapping onto a line of its own.

## 1.1.2 — Moving day (2026-10-31)

- **Removing a library folder no longer freezes the app.** Taking a folder out
  of a library — or deleting a library, or a scan letting go of a lot of files
  gone from disk — kept every other request waiting until it was done: the
  guide, the library pages and channels moving on to their next program. On a
  big TV library that was minutes. The guide had no index on the file each row
  plays, so every file forgotten read the whole guide; now it has one, and the
  files go a few hundred at a time so the rest of the app keeps its turn.
  Forgetting 21,000 episodes went from 16 seconds of nothing else happening to
  under a second, with nothing waiting more than a few hundredths of one.
- **Moving a library's folder keeps everything.** Swapping a library's folder
  for a new one — a share renamed, a library moved to another disk — used to
  forget every file in the old folder and read the new one from scratch: the
  collection picks of single episodes and movies, every broadcast episode, act
  breaks, episode details and aired history went with them. Now a removed
  folder's files are set aside, not forgotten, and the scan that follows finds
  them in the library's other folders by name and size; they keep their place
  on the channels. This works whichever order the folders are added and
  removed, and when the files were copied rather than moved. Removing a folder
  now asks first, and adding one scans it straight away.
- **A moved file with no artwork of its own moves on the first scan.** A scan
  skipped an unchanged file before noticing it had moved, so a movie with no
  poster beside it (its art from TMDB) stayed at its old path until a second
  scan. Removing the old folder between the two forgot it.

## 1.1.1 — Bubbles that glide (2026-10-30)

- **Bubbles moves smoothly.** The balls and the background now drift by
  fractions of a pixel at a true 30 frames a second. Before, they ticked along
  a whole pixel at a time and every sixth frame repeated, so the motion
  stuttered. Clips already built are rebuilt in the new motion on their own,
  and building one is quicker than it was.
- **The Bubbles preview shows your shows.** Previewing a Bubbles ident in the
  editor showed only the channel's logo, because an ident that isn't saved yet
  had no channel to take shows from. It now uses the channel you're editing,
  and the block you've picked for it.

## 1.1.0 — Your shows in the break (2026-10-30)

- **Bubbles, a new break look.** Your shows inside glass balls drifting over a
  lit colour field, your channel's logo in the big one in the middle — up to
  sixteen shows at a time, drawn from the title logos the library already has.
  Pick it on a channel's **Breaks** tab like any other look.
- **Whose shows it carries.** By default a Bubbles ident shows the shows of
  the block the break falls in, so a Nick at Nite break carries Nick at Nite's
  and a SNICK break carries SNICK's. Outside any block there's nothing
  narrower to go on, so it carries the whole channel's lineup — and an ident
  set to **The whole channel** always does. A title with no logo on disk is
  left out rather than drawn as a gap, and the picture sizes itself to however
  many shows there are: four shows are four balls with room around them, not a
  grid with holes in it.
- **The clock keeps time when the clocks change.** On the night the clocks go
  back, a channel on a broadcast clock sat in one dead break through the whole
  repeated hour — a 67-minute break where seven minutes were due — and a guide
  channel showed one slab of guide for the same stretch. The next line is now
  worked out in real time rather than by walking the local clock, so the lines
  stay a real half hour apart through both changes. Nothing to do: the next
  replan lays the timeline out correctly.

## 1.0.0 — Ready for every TV in the house (2026-10-29)

- **Parental controls.** Set a PIN in Settings → Parental controls, then lock
  a whole channel on its Settings tab, or just a block's hours — a late-night
  horror block — in the block's editor. A locked program doesn't play in TV
  mode until the PIN is entered, and the guide shows it as **Locked**, with
  no title or picture. The PIN unlocks everything in that browser for four
  hours, or until it's closed. Turning a lock off, or changing the PIN, asks
  for it too (#10).
- **A player's own channels.** A player given its own links can be kept to
  some channels (Settings → Sign-in → Player links → Just these): the rest
  are left out of its M3U, guide and tuner, and won't play through its links.

- **Runs on ARM.** The image is built for arm64 as well as amd64, so a
  Raspberry Pi 4 or 5 (on a 64-bit OS), an ARM NAS or Docker Desktop on a
  Mac pulls the same `ghcr.io/tronvondoom/mosaictv` and gets its own. On ARM
  channels are encoded on the CPU — on a Raspberry Pi 5, one or two at 720p
  watched at once. Each platform is built on its own kind of machine and
  started once before it's published, and the tests run on both (#6).
- **Sign-in can't be walked past through Docker's own address.** Home
  signing in by itself trusted any private address — including the gateway
  Docker hands requests over from. On Docker Desktop, WSL, rootless Docker,
  or a Linux host taking visitors over IPv6, that let anyone who could reach
  the port in as if they were at home. Requests from that address (and every
  request inside a VM's NAT) now sign in like anywhere else. **Tailscale on a
  Linux server — Unraid's plugin among them — hands its visitors over from
  that address too**, so with sign-in on, each device you use over Tailscale
  signs in once. If a Plex or Jellyfin on the same machine reads MosaicTV's
  tuner while sign-in is on, give it a player's links. Or switch on
  **Requests from …** in Settings → Sign-in, which says when the last one
  came, whether it was over Tailscale, and from what.
- **The server learns its Tailscale address on a Linux server too.** There
  Tailscale hands its visitors over from Docker's own address, so the
  address the app falls back to when it leaves the house was never learned.
  A request through that address that names a Tailscale IP now counts (a
  MagicDNS name still only straight from Tailscale).
- **Sign in to Plex, Jellyfin or Emby.** Adding a library from a media
  server no longer needs a token dug out by hand. **Sign in with Plex**
  opens Plex's own sign-in in a new tab, and MosaicTV lists your servers,
  tries each one's addresses itself and keeps the first that answers (or
  shows every address it tried and why it failed). Jellyfin is found on
  your network or the Docker host, then signed in to with Quick Connect — a
  code to enter in Jellyfin — or a user name and password; Emby takes a
  user name and password. The sign-in is kept for the next library and
  Sign out is beside it. Tick several libraries at once — music too — check
  where their folders are here, filled in where MosaicTV can tell, and each
  becomes a library, read straight away. Adding a server by its address
  and key is still there for one the sign-in can't reach.
- **Libraries follow their server's changes as they happen.** MosaicTV
  keeps a connection open to each server, and when one says something was
  added, changed or removed — a new episode, a title fixed, a movie
  deleted — it rescans just the folders that changed about fifteen seconds
  later and reads the server again. The library's card says **Listening for
  changes**, or **Can't reach … — trying again** with the reason; once the
  server is back, the whole library is scanned for what changed meanwhile,
  and a Plex server that moved to a new address at home is found again
  through the sign-in.
- **A smoother first run.** A new folder library is scanned as soon as it's
  added. The folder picker opens on your media folder (it failed outright
  when MosaicTV ran from source), and a folder typed in that can't be opened
  falls back to it. The add form suggests a name and folder that fit the
  type picked, and a library left unnamed takes the suggested name. The
  Library page's figures catch up when a library is added (and read "1
  movie"), a library read with no TMDB or TheTVDB key says it read the files
  alone rather than "0 matched · 1,023 not found", a page still loading
  shows its shape instead of a blank screen, and the first notice reads "The
  built-in ident is ready".
- **Security updates.** The server's dependencies are updated past four
  advisories (in express's request parsing and in zod), with no changes to
  how anything works.

## 0.25.3 — Found over Tailscale (2026-10-28)

- **The server remembers its Tailscale address.** Open MosaicTV once at
  the server's Tailscale address, and it keeps that address and hands it
  to a signed-in app (`GET /api/addresses`). An app set up at home can
  then carry on over Tailscale when you're away, with nothing to type. It
  only keeps addresses it was reached at straight from Tailscale (a
  100.64.0.0/10 or fd7a:115c:a1e0::/48 address, or a `.ts.net` name), and
  forgets one it hasn't seen for 60 days.

## 0.25.2 — Faces in frame (2026-10-26)

- **Faces stay in the picture at the top of the guide.** That picture is
  much wider than the artwork it shows, so cropping the artwork from the
  middle cut off its top, which is where most artwork puts the faces. It's
  now cropped from higher up, the way the movie and show pages already were.
  Channel cards get the same.

## 0.25.1 — Sharper pictures (2026-10-26)

- **A sharp picture at the top of the guide.** The live channel's picture
  was a 780px image stretched across the screen, so on a big screen it
  looked soft and blocky. It now comes at up to 1920px, and each screen
  takes the smallest size that stays sharp, so phones and small cards don't
  download the big one. The pictures behind what's on now in the guide rows,
  and the library home's on-now cards, get the same treatment.
- **Wide channel logos you can read.** Beside the channel's number (at the
  top of the guide, and on channel cards) a wide logo was squeezed into a
  square and came out a few pixels tall. It can now be up to three times as
  wide as it is tall.

## 0.25.0 — Ready-made profiles and Scan all (2026-10-26)

- **Ready-made encoding profiles.** Settings → Encoding now comes with four:
  720p, 1080p, 1440p (2K) and 2160p (4K). All run at 30 fps and medium
  quality, use the GPU when there is one, and even out the volume from one
  program to the next. Each is added once, so one you delete stays deleted.
- **1080p is the default.** It's labelled "1080p (Default)", and new
  channels start on it. Pick another default under Settings → Encoding. The
  default can't be deleted, and deleting any other profile moves its
  channels onto the default.
- **No more built-in 720p.** Every channel now has a real profile. On
  upgrade, channels that used the built-in 720p move onto the new 720p
  profile: the same picture, but with the volume evened out. Move them to
  1080p on the channel's Settings tab if you like.
- **More bitrate for big pictures.** A profile above 1080p used to get
  barely more bitrate than 1080p. At medium quality, 1440p now gets about
  16 Mbps and 4K about 26.
- **Scan all.** The Library page has a Scan all button at the top that
  scans every library, one after another. The button and progress bar say
  which library it's on ("Scanning 2 of 5"), and the notification bell
  shows one "Scanned all 5 libraries" with what they found between them. If
  one library can't be scanned, the rest still are.
- **One toast per finished job.** A finished scan, metadata fetch or ident
  build showed its toast twice; now it shows once.

## 0.24.2 — Steady through the night (2026-10-25)

- **No more "Reconnecting…" loop on a channel left on for hours.** The live
  stream only told players the time of day at the start of each program, and
  that start drops out of the stream's playlist a couple of minutes in.
  Players built on Android's ExoPlayer (most Android TV and Fire TV players)
  then lost track of where they were: they slowly fell behind live, fell off
  the back of the playlist when the next program began, and could then
  reconnect every half minute or so until that program ended. Every segment
  of the stream now carries its time, so players always know where they are.

## 0.24.1 — Revivals as shows of their own (2026-10-25)

- **Shows of one name but different years are kept apart.** A show's
  folder year was dropped before it was filed, so "Scrubs (2001)" and
  "Scrubs (2026)" were both "Scrubs": the revival's episodes went into the
  original, and didn't show up as a show of their own. Now a folder of
  another year is a show of its own, titled with its year ("Scrubs
  (2026)"); rename it if you like. A folder with no year, or the same year,
  still joins the show of its name, so "Gargoyles (x264)" stays with
  "Gargoyles (1994)".
- **Shows already filed together split on the next scan.** The original
  keeps its title, its match, its place in collections and its broadcast
  episodes; the other years become shows of their own and are matched on
  their own. A collection that picked the whole show no longer plays the
  other years' episodes — add the new show to it if you want them.
- **Media-server libraries too.** Two Plex, Jellyfin or Emby shows of the
  same title are kept apart by their year the same way.
- A show titled with its year is looked up as its title and that year, both
  when its details are read and in Fix match.

## 0.24.0 — The glass strip (2026-10-24)

- **A slimmer banner while watching.** TV mode's "what's on" banner is now
  one slim glass strip along the bottom: the channel's tile, the title's logo
  over its episode, how far in (a broadcast episode's parts and breaks to
  scale, and which part is on) and what's next. It takes about a seventh of
  the screen; on a phone held upright it stacks into a compact card. The big
  channel number no longer flashes up on a tune, since the strip says it;
  typed digits still show.
- **Logos across the whole guide.** Every program in a channel's guide now
  says whether its title has a logo, not only what's on now and next, so the
  apps can show the logo of a program that's over or still to come.
- **Logos kept ahead.** Every show's and movie's logo is fetched into the
  server's cache in the background (at start, after a library's details are
  read, and after a Fix match), so the first time one is shown it's there
  at once instead of waiting on TMDB. Logos are served at one size to every
  app.
- **Up-next cards.** The Art banner has rounded corners, the Logo bar is
  round at both ends, and the Preview has a frame in the brand's colours
  with the Snipe's gradient on its Up next tag. On a see-through channel
  logo, the Snipe now brings the logo up to full strength as the ribbon
  slides out, instead of drawing it a second time over itself.

## 0.23.0 — New up-next cards (2026-10-23)

- **New up-next cards.** Five looks, redrawn in the app's typeface and colours:
  the **Art banner** (a bar filled with the next program's artwork, a violet
  time block and the title's logo), the **Logo bar** (a slim frosted bar with
  the title's logo standing up out of it), the **Snipe** (a ribbon that slides
  out from behind the channel's own logo), the **Preview** (a little screen
  of what's next) and **Coming up** (the next program and up to four after
  it, on a timeline). Pick the look under General → Coming up next; Coming up
  has a new **Programs to list** setting (1–5).
- **Logos on the cards.** A show's or movie's logo stands in for its name
  wherever one was found (0.22.0); a title with none keeps its name.
- **Every part, with its time.** A broadcast episode's card names every part;
  Coming up gives the time each one starts.
- **Clear of the logo.** A card set where the channel's logo is steps above
  it (or below it, at the top) instead of covering it.
- **The side bars.** The art banner and logo bar start at the screen's edge,
  so on a 4:3 show their outer end sits in the black bar, not on the picture.
- **Upgrading.** Glass becomes Coming up listing one program; Broadcast
  becomes the Art banner. Song screens keep their compact card in the corner.

## 0.22.0 — Show and movie logos (2026-10-23)

- **Logos.** A show's or movie's logo — its name as artwork, like the All in
  the Family wordmark — is shown where its name is: on its page, in the
  Guide's big "now playing" panel, on the library's "On air now" shelf, on
  the Watch banner and in quick look (an episode's show's logo, beside which
  episode it is). A title with no logo keeps its name as text.
- **Where they come from.** The same sources as posters, in each library's
  order: TMDB (English or wordless logos), TheTVDB (its clear logos), and
  Plex, Jellyfin or Emby for a library read from one. A logo file beside the
  media comes first: `clearlogo.png` or `logo.png` in a show's folder, and
  for a movie `<Movie name>-clearlogo.png`, `clearlogo.png` or `logo.png`
  (PNG or WebP, so it can be see-through).
- **After upgrading.** Titles already matched look up just their logos once,
  in the background — one request each, not a full metadata refresh — and
  TV and movie libraries are scanned once to pick up logo files and media
  servers' logos.

## 0.21.0 — A new look (2026-10-23)

The whole web app is redrawn and reorganised. Nothing it can do has
changed: every setting, button and view from 0.20.0 is still here, some of
them in a new place. The server is untouched.

- **The look.** One typeface (Outfit) in place of the condensed capitals and
  the monospace text, frosted glass tiles on a near-black background, and a
  single violet accent. Red still means live, and amber now only ever means
  breaks.
- **Five places.** A slim rail down the left side (on a phone, a bar along
  the bottom: Guide, Channels, Library, More) holds Guide, Channels,
  Library, Studio and Settings, with search at its top (Ctrl K) that finds
  channels, titles and settings sections. Every page below the top level
  starts with a breadcrumb.
- **The Guide is the home page.** What's on now on one channel, large, with
  what's up next beside it, and then every channel in the grid. A program
  that airs in parts shows its parts and its breaks as a bar along its foot.
  Tap a channel's tile in the grid to bring it up top. The old Dashboard is
  gone: its guide is here, its library figures are on the Library page, and
  its server chart is in Settings › Activity.
- **Channels.** Each channel is a card with its number, logo, what it's
  airing and the shape of its schedule, with Watch in one tap. Channels can
  be filtered by group. The guide that used to sit below the cards lives on
  the Guide page.
- **New channel in three steps.** Name it, pick what it plays from your
  shows, movies and music as posters, then choose all day or in blocks. The
  channel is saved after the first step, so you can leave and finish it
  later; the picks become the channel's own collection.
- **A channel's page.** Four tabs, On air, Schedule, Breaks and Settings,
  under one header that shows its live picture, number, logo and what's on,
  with Watch and Copy stream URL. The channel's collections are at the foot
  of the Schedule tab now. Old links to the General, Collections and Guide
  tabs land on their new homes.
- **Library.** Tiles at the top switch between libraries, the toolbar and the
  A–Z bar are restyled, and show, movie and artist pages have new headers.
  The Library page's summary line counts episodes, movies, songs and the
  total running time, and says when files are missing on disk.
- **Settings › Activity.** The Logs page moved into Settings as Activity,
  with the server's status, its CPU and memory chart, and the log with every
  filter, Copy all, Download and Clear. `/logs` lands there.
- **Phones.** No screen scrolls sideways at phone width, and save bars clear
  the bottom tab bar.

## 0.20.0 — In season, signed in, and on the guide channel (2026-10-22)

- **Seasonal blocks.** A time block can air only between two dates — Oct 1
  to Oct 31 every year, or Dec 20 to Dec 26 2026 once — picked in a new
  Season section of the block editor, with October, Christmas, the holidays
  and Summer one click away. In its season a block takes its hours from any
  all-year block under it, which plays up to it, ends on time and picks up
  again after; a shorter season can sit inside a longer one (Halloween night
  inside an October of movies) and wins its days. Out of season it isn't
  there and the schedule plays as it always does. Blocks with a season are
  striped on the weekly grid, side by side where two share a slot. The
  weeks-ahead view says where each one's season stands, and the schedule
  notes say when one is about to start, has just ended, or (a one-off) is
  over for good, and whether its collection runs out before its season does
  (#5).
- **Holiday episodes in their season.** A new switch on the Schedule tab
  keeps Christmas episodes to late November through New Year, Halloween ones
  to October, Thanksgiving ones to November — and Valentine's, St.
  Patrick's, Easter, New Year's and the Fourth of July to theirs. An episode
  counts when its title names the holiday ("A Rugrats Christmas", "Treehouse
  of Horror"); out of season its turn is skipped. Movies air as usual. The
  schedule notes count a channel's holiday episodes and turn the switch on in
  one click.
- **Promos in breaks.** A break can end on a twelve-second promo for
  something later on the channel — "Tonight at 8", "Saturday at 9 AM" — with
  the program's backdrop and poster, drawn in the up-next card's look and
  faded in and out over the break's music. Set how often on the Breaks tab
  (every break, or one in 2, 3 or 5; off by default), which shows the promo a
  break would end on now. Promos are picked from the guide as their break
  airs: movies, blocks starting (by the block's name), broadcast episodes,
  premieres and prime time come first, each break picks among the best few,
  and each thing is promoted at its soonest airing. Short breaks and breaks
  playing a reel keep their ident (#8).
- **A guide channel.** A channel's picture can be the guide, like the old
  cable guide channel: every other channel's now and next, ninety minutes of
  the grid scrolling up the screen, with a live clock, the date and a window
  on something that's on — so a player that can only tune channels (an IPTV
  app, Plex) can see what's on. Set it on a channel's General tab under
  Picture, in the Classic blue look or the app's own (Mosaic), with a preview
  of how it would air now. Songs in its schedule play underneath; with none,
  it's silent. It's built from the same schedule as the XMLTV feed, and the
  guides list it as one program a half hour (#9).
- **Retro looks in TV mode.** A Looks button (or R) dresses the picture up
  for the shows it's showing, in the browser only: **CRT** (or C) — scanlines,
  a gentle curve and a glow, drawn on the graphics card — **TV set**, an old
  set around a 4:3 program instead of black bars down its sides (it appears
  only while the picture has them, with the channel in the dial's window), and
  a **classic guide** in the blue, boxy cable-guide look. Each is remembered
  in the browser; the channels and every other player are untouched (#11).
- **Sign-in, for watching away from home.** Settings → Sign-in can make
  MosaicTV ask who you are: a password, or a code a device shows and you
  approve on one that's signed in already (Settings → Sign-in, or `/pair`).
  Home stays as easy as ever — the home network and Tailscale can sign in by
  themselves — while anything through a reverse proxy or a tunnel has to sign
  in. Players get links of their own (M3U, XMLTV, tuner) with a key in the
  path that reaches the channels and their guide and nothing else, casting
  hands the TV a link of its own, and everything signed in is listed, with
  when and where it was last seen, to sign out. Off by default; a content
  reset leaves it as it was, and `MOSAICTV_RESET_SIGN_IN=1` turns it off if
  the password's lost (#4).
- **Libraries from Plex, Jellyfin or Emby.** Library → Sources → Add a library
  can read a TV or movie library from a media server: connect with its
  address and token (or API key), pick one of its libraries, and say where its
  folders are here — filled in where MosaicTV can tell. The server names the
  shows, seasons, episodes and movies and brings their descriptions, genres,
  ratings, dates and artwork; MosaicTV indexes and plays the files from disk as
  ever, so nothing streams through the server. Each scan reads it again and
  matches every file by its path; the library's card says how many it found,
  and names one it didn't to check the folders by. A show filed by its folder
  name joins the server's, its collection picks and broadcast episodes with
  it. The server's key never leaves MosaicTV — its artwork is fetched through
  it. Folder libraries work as they always have (#7).

## 0.19.0 — A smaller screen, and a volume knob (2026-10-07)

- **Picture in picture in TV mode.** A new button beside Full screen (or
  the P key) pops the channel into a small window that stays on top of
  other tabs and apps while the TV-mode tab stays open. Its skip buttons
  flip channels, and so do media keys and the system's media controls,
  which show what's on and the channel's logo. Firefox has its own
  picture-in-picture toggle on the video, so the button isn't shown there.
- **A volume slider in TV mode.** It sits beside the mute button, the
  − and + keys turn it down and up, and it remembers its level. Turning it
  up unmutes. Phones keep using their own volume buttons.

## 0.18.0 — A guide that looks back (2026-10-07)

- **The guide shows what just aired.** The guide always left room for the
  half hour before now, but the read behind it only ever sent programs that
  hadn't ended, so that room stayed empty on every channel but one in the
  middle of a two-parter. Now the Dashboard shows the last half hour, and the
  full guide on the Channels page and a channel's Guide tab scroll back three
  hours — past the hour the schedule keeps a program for, into the channel's
  history, with the breaks between programs filled in and a block of songs
  listed whole. A program that already aired opens its details like any
  other. The history now keeps the collection a program came from, so a
  music channel's past hours are named as they were on air.

## 0.17.2 — A guide that stays up (2026-10-07)

- **The guide stays up on a page left open.** The Dashboard's guide went
  blank about ten minutes after the page was opened, whenever no channel's
  schedule changed in that time, and came back only with a reload. Now a
  page keeps showing what it fetched for as long as it's open, and the
  guides on the Dashboard, the Channels page and a channel's Guide tab
  fetch again every few minutes as well as whenever a schedule changes. The
  same fix keeps the live cards from turning "Off air" between programs, and
  a movie's, show's or artist's On air section from going back to a loading
  placeholder (#3).

## 0.17.1 — Up next, as scheduled (2026-10-06)

- **The up-next card follows a schedule change.** The card is drawn into a
  program as it starts, so an edit made while a program was on — a
  collection's shows, a block, the rotation — reached the card only at the
  next program, and until then it named what had been next before. Now, when
  an edit changes what's next, the program on air picks up again from where
  it is with a card naming what actually airs, after a moment's blink for
  anyone watching. A music channel's up-next corner follows too, and an edit
  that leaves what's next alone doesn't touch what's on air. Thanks to
  DarthKallos for the report (#2).

## 0.17.0 — Backups that come back, and GPUs that encode (2026-10-05)

A backup you can restore from Settings, Intel and AMD GPUs that encode at
last, live segments that can stay in RAM — and a round of fixes from a look
over the whole project, several of them found in a live server's logs.

- **Restore a backup, from Settings.** **Settings → Maintenance → Restore a
  backup** takes the `.tar.gz` that **Download a backup** saves and puts the
  instance back as it was: libraries, channels, settings and uploads.
  MosaicTV checks it first — a backup from a newer version is turned away —
  then restarts and puts it in place as it starts, before anything opens the
  database, upgrading one from an older version as it comes in. The database
  it replaces is kept in the data folder's `backups/`. The page reloads when
  MosaicTV is back. On Unraid, where a container doesn't start again by
  itself unless it's set to, press **Start** and the backup goes in then.
  Backups from earlier versions restore too.
- **Live segments in RAM.** A playing channel writes a few seconds of video
  every few seconds, all day, to the data folder — on Unraid usually the
  cache SSD. Set `HLS_DIR` to a RAM disk (`--tmpfs /transcode:size=1g`) and
  they're written there instead; about 225 MB per 1080p channel playing at
  once. **Settings → Maintenance** shows where they're going, and whether
  that's in memory. See Live segments in RAM in the install docs.
- **Intel and AMD GPUs encode.** The image listed QuickSync and VAAPI but
  carried no driver for either, so an Intel or AMD GPU failed its test encode
  and every channel quietly fell back to the CPU. The drivers are in the image
  now: pass the GPU in (`--device /dev/dri`, see Hardware Acceleration) and
  **Auto** finds it — QuickSync on 11th-gen Core, Arc and newer, VAAPI on older
  Intel and on AMD.
- **A backup a fraction of the size.** **Download a backup** took the whole
  data folder: the live streams' segments, which once made it fail part-way,
  and caches MosaicTV makes again by itself — built idents, now-playing
  screens, thumbnails, downloaded artwork — most of a big library's gigabyte.
  It now takes the database, your uploads and the covers copied out of your
  music, and the database as one consistent copy rather than the live file as
  it's being written. Restoring is in Troubleshooting & Backup.
- **Fewer false alarms in the log.** A player's MPEG-TS stream (Jellyfin,
  Plex) arrives a segment at a time, and a gap of five or six seconds between
  them was logged as *stream is frozen here* — hundreds of times a month, each
  one "recovered after 0s". Only a quiet longer than the player's cushion is
  logged now, and the recovery says how long the quiet really lasted.
- **A player that stops reading lets the channel go.** A Jellyfin connection
  that stopped reading without closing kept its channel encoding, for nobody,
  for 30 hours. A player that hasn't taken anything in two minutes is now
  dropped (one that's still there reconnects at the live edge), and the
  channel stops as it does when the last viewer leaves.
- **Stops and updates in a moment.** Stopping or updating the container sat
  for ten seconds and then killed MosaicTV mid-write — it never heard Docker
  ask it to stop. It now stops its encoders, lets go of its viewers and
  closes the database straight away.
- **Reset to a clean slate, properly.** It left idents, encoding profiles and
  uploaded music and clips behind, deleted the MosaicTV logo until the next
  restart, and with *Delete uploaded files too* off, kept your music but not
  your logos. Now every library, channel, collection and setting goes, and
  everything made for them; your uploads either all go or all stay, still in
  the Studio; and it starts again with the MosaicTV logo and starter music a
  new install has.
- **Big uploads don't hold up the streams.** A clip or song uploaded to the
  Studio was read whole into memory and written in one go, stalling every
  live stream while it wrote. It's written as it arrives now, and one over
  the 500 MB limit is turned away before it's sent.
- **A page that breaks says so.** An error while drawing a page left a blank
  window. Now the page says what went wrong, with **Reload** and **Copy
  details** for a bug report, and the sidebar stays, so every other page is
  still a click away. After an update, a page whose script has changed asks
  for a reload.
- **The app loads half as much to start.** Each page is its own script,
  fetched in the background once the first is drawn, so the first screen
  waits on its own code — 400 KB rather than 750.
- **Checked before it ships, the app too.** CI now lints the web app for
  React's rules of hooks and runs its tests, as it does the server's; and the
  dependencies with known vulnerabilities are updated.

## 0.16.0 — Hour blocks, and pages that open at once (2026-10-05)

A music channel's guide listed the way a cable guide lists one, pages that
open on what they showed last time, and a server that sends a fraction of
what it did.

- **Songs read as hour blocks in the guide.** A song is three or four minutes
  long, a sliver too narrow for its name. Songs and music videos that air one
  after another are now listed as one program an hour, named after the
  collection they came from — *80s Hits, 8:00–9:02* — the way a cable guide
  lists a music channel. The block on now names the song playing and the rest
  the artists coming up, with marks along the bottom where each song starts;
  select one for its set list, every song with its time and cover. Plex,
  Jellyfin and other players get the same blocks in the XMLTV guide, the set
  list as the description. A channel that would rather list each song sets
  **In the guide** to **Each song**, under **Music** on its General tab.
  Guide rows built before the upgrade are named after the channel's
  collection, or the channel, until the guide reaches past them.
- **Pages open at once.** Every page used to start from a blank skeleton and
  wait on the server — on a remote link, a second or more for a library's
  grid. A page you've opened before now draws straight away from what it
  showed last time and checks for changes behind it, and that's kept in the
  browser, so a reload or tomorrow's visit is just as quick. What's on now
  and the guide are never shown from a copy more than a few minutes old, and
  nobody is shown as watching until the server says so. A new version starts
  fresh.
- **Less to download.** Nothing the server sent was compressed. The
  pages' data and the app itself now go compressed, a fifth to a tenth the
  size, and the app's own files are kept by the browser until the next
  version rather than asked for on every visit. Streams and the tuner
  discovery files are sent as they were.
- **The Library page's cards show their posters plainly.** Six posters
  across (seven square covers for music), nearly straight and crisp, every
  other column half a tile lower, drifting apart under the pointer. They're
  drawn from the whole library — a music library's used to be one artist's
  albums over and over — with no repeats. A long library name wraps rather
  than cutting off, and four libraries sit two by two.
- **Channel cards show just their number.** The small logo beside the number
  is gone, on the Channels page and the Dashboard alike. The logo is still the
  card's picture when nothing's on.
- **A two-parter on now is whole in the guide.** An airing whose first part
  had already played (a 2 Stupid Dogs in its second half) was drawn from the
  part on now. It's drawn whole again, and the guide's read sends a fraction
  of what it did.

## 0.15.2 — Square covers (2026-10-04)

- **Music's covers are square everywhere.** Album covers, artist pictures
  and songs showed as tall posters in a few places outside the library's own
  grids: a music channel's Collections tab, the now-playing art on a
  channel's card and at the top of its page, and the Library page's tile
  wall and "Recently added" shelf for a music library. They're square now,
  as they are in the library. Movies and shows keep their posters.

## 0.15.1 — Channels by number (2026-10-04)

A fix for a blank Breaks tab, and channel pages that go by the number you
gave the channel.

- **The Breaks tab opens when a block keeps its own clock.** A time block with
  a broadcast clock of its own, on a channel with the clock off, left the
  Breaks tab blank. It now opens, and says the block runs on its own clock
  with a break after every program.
- **Channel pages go by number.** Channel 64's page is `/channels/64` — it was
  the channel's internal id. A draft, with no number yet, is
  `/channels/id-7` until it gets one, and the address follows the number
  when you change it. Old links and bookmarks still open the right channel.

## 0.15.0 — Mosaic on every break (2026-10-04)

A new look for station breaks, made the default — and frosted glass that keeps
a wide logo from turning into a banner.

- **Mosaic, in place of Spotlight.** A new ident look: your logo on a wall of
  glass tiles, with rings of light spreading out from behind it through the
  tiles, the wall shading through violet, blue, cyan and magenta as it runs, a
  few tiles sparkling. It loops every 30 seconds. Spotlight is gone — an ident
  that had it airs as Mosaic from the upgrade on, with nothing to do.
- **Mosaic is the default look.** A new channel starts with a Mosaic ident, a
  new ident opens on Mosaic, and Mosaic is what fills the rest of a break a
  reel's clips don't cover, and what stands in when a channel's idents can't
  play. Idents you already have keep their look.
- **Frosted glass, for logos drawn edge to edge.** A logo that fills its
  picture right to the sides — a wordmark like Cartoon Network's, Toonami's or
  adult swim's — ran into the next one in the rows behind the glass, so each
  row read as one long banner. Every logo in the rows now has room either
  side. Frosted idents rebuild in the new look on their own.
- **The up-next card names a split episode once.** With breaks inside
  programs on, the card listed an episode's title once for every act.

## 0.14.0 — Filed by artist, added from anywhere (2026-10-04)

Music filed as a music app files it, a library that follows its scan, Add to a
channel from any title, phones that can do it all — and an image tag that
moves only on a release.

- **`:latest` is now the latest release.** It used to move with every change
  to `main`, so an install that updates itself could take something
  unfinished. Now `:latest` moves only when a version is released; every
  change lands on **`:edge`** first, for anyone who wants to test what's
  next. Each release is still there pinned as `:vX.Y.Z`. Nothing to do: an
  install on `:latest` stays on it.
- **The exact build, in Settings.** **Settings → Maintenance** shows the
  version you're running, and on `:edge` the commit too (`0.14.0+cb8eee7`) —
  put it in a bug report.
- **Credits.** **Settings → Maintenance** names where artwork, details and
  lyrics come from — TMDB, TheTVDB, MusicBrainz, the Cover Art Archive,
  LRCLIB — and FFmpeg, which does the encoding.
- **Artists, albums, songs.** A Music or Music Videos library lists its
  artists — square tiles, their own picture or their newest cover — with
  **Albums** and **Songs** (or **Videos**) a click away. An artist's page has
  where they're on, and their albums oldest first, each with its cover and its
  songs in order (music videos as stills), and their music on no album last.
- **Album picks.** A collection can take one album, as it takes one season of
  a show: from the search box, or **Add album to a channel** on the artist's
  page. Artists and albums turn up in the header's search too.
- **Take turns.** *Rotate shows* is now **Take turns** (and *Take turns,
  mixed*), and it takes turns by **artist** as well as by show: a station of
  forty artists plays one song from each in turn. Before, every song and music
  video shared a single turn, so a music collection never rotated at all. A
  music collection already on it starts each artist from their first song.
- **An add box you can browse.** Adding to a collection, the results come
  grouped into TV Shows, Movies, Music and Music Videos, with a tab for each:
  pick one with nothing typed and it lists that kind A–Z. Step into a show
  for its seasons and episodes, or an artist for their albums and songs, and
  add the whole thing or a piece. It stays open while you add, and ticks off
  what's in the collection already.
- **No artist twice in a row.** Shuffle keeps the same artist from playing
  back to back, across passes too.
- **Orders in your collection's words.** The order picker describes each
  order in shows and episodes, artists and songs, or both, as the collection
  holds.
- **Words that fit music.** *Restart from S1E1* is **Start over**; the guide,
  weeks ahead, the schedule, the loudness and watermark settings and the
  Dashboard no longer assume everything is a show. A music library's card and
  header count artists, and its "on a channel" count includes artist, album,
  song and music-video picks.
- **No logo means no logo.** A channel set to *No logo* used to wear the
  MosaicTV icon anyway — in the corner and in players' guides. The icon is now
  an ordinary logo, **MosaicTV (default)**, that new channels start on; every
  channel that was showing it is moved onto it on upgrade, so nothing changes
  on air. *No logo* now shows none. A collection's picker says **The channel's
  logo** for what it always meant.
- **Breaks that explain themselves.** A block's **Breaks** settings now say
  what a break is — time between programs when the channel airs its idents —
  and what each choice does, in that block's own times. *Leftover time* is
  **End**: **Run over** (the last program can finish late), **Break at the
  end** (only what fits plays, and the minutes left are one break, so the next
  block starts on time — with a worked example) or **Between programs**. On a
  broadcast clock, where those last two were the same, it's **Run over** or
  **End on time**. The docs gained a section on starting and ending on time.
- **Music filed by album artist.** Songs file under their album's artist, as
  in Plex, instead of under whoever each track credits — so a soundtrack is
  one album under Various Artists rather than one album per singer, and a
  game-music set one album per volume rather than one per composer. Each song
  keeps its own artist, shown beside it and in the guide, on the up-next card
  and the now-playing screen. Tracks tagged as a compilation file under
  Various Artists; an album with no album-artist tags whose songs credit
  different people is still filed as one. Artist picks made before keep
  finding the same songs, and Take turns and the shuffle's spacing go by the
  album artist. Each Music library is scanned once after the upgrade to read
  the album-artist tags.
- **A set is one album.** A set whose discs are each tagged as an album of
  their own — "The Ultimate Hits (CD1)", "The Ultimate Hits, Disc 2" — or
  filed in a disc's folder (Album/Disc 2/) is one album, its songs by disc,
  and an album called "Disc 2" is no more. Each Music library is scanned
  once after the upgrade to put it together; nothing is probed again.
- **No hole in the guide after renaming files.** Renamed or deleted files take
  their guide entries with them at the next scan, and a rebuild — or Start
  over — picked up at the next program still in the guide, which could be
  days away: the channel sat off the air until then. A rebuild now starts
  where the hole does — the end of what's on air, or a moment from now.
- **A calmer now-playing screen.** The album look sits in the middle half of
  the frame — the cover in one column, the song beside it in the next — in
  smaller type, and a long title or album name takes a second line instead
  of being cut short. Under the album it says where the song sits on it:
  *Track 3 of 12*, and *Disc 2* in a set.
- **What played before, and what's next.** Along the bottom of the album look,
  the program before the song sits in the left corner and the one after in
  the right, the whole way through — in place of the Up next card over a
  song's last 20 seconds. A logo in a bottom corner lifts them both above it.
  On for every channel; switch it off under **General → Music**.
- **`.plexignore`.** Folders and files a `.plexignore` names are left out of
  a library, as Plex leaves them out — a podcast's raw recordings in the music
  folder no longer turn up as albums. Files indexed before go at the next
  scan, though they're still on disk.
- **A library that follows its scan.** New titles turn up and removed ones go
  while a scan runs, on the grid and on any open show, movie or artist page,
  as in Plex — no refresh, and the grid keeps its place (it used to jump back
  to the top once a scan finished). Metadata fetches arrive the same way.
- **Add to a channel, from anywhere.** Every show, season, episode, movie,
  artist, album and song has a **⋯** with *Add to a channel…*, opened by a
  long press on a phone or a right-click too. A title can be in any number of
  collections but in each just once: the dialog marks a collection that
  brings it in already — the whole show for an episode, the album for a song,
  a smart filter — as **Already in**, and one with part of it says how much
  and adds the rest. Adding something a collection already has is refused.
- **Albums of their own.** An artist's page shows their albums as covers;
  each opens its own page of songs, so a 39-volume set is 39 covers rather
  than one 1,300-song list.
- **Phones and tablets.** Controls that only appeared on hover — each item's
  ⋯, the Watch button on a channel card — are always shown on a touch
  screen, and a collection's posters are moved and removed with a long press
  (Move earlier, Move later, Remove), in place of the mouse's drag and ×. The
  Breaks and Guide tabs no longer push buttons off the side of a phone.

## 0.13.0 — On the clock, and on the radio (2026-10-01)

A broadcast clock and real commercial breaks, a guide that follows your edits,
TV mode, music channels, and a sturdier foundation under all of it.

- **A broadcast clock.** A channel can start every program on the :00 and :30
  (or the quarter hour, or the hour), like broadcast TV: each program is
  followed by a break up to the next line. A block can keep its own clock, or
  none. A program that runs a minute or less past a line hands straight over.
  The XMLTV guide lists a short break as part of the program before it, so a
  22-minute episode shows from :00 to :30.
- **Breaks inside programs.** On a clock, a channel (or a block) can share
  each slot's break time out across the program's act breaks — the points it
  cut to commercial when it aired — with the last of it after, instead of all
  at the end. A multi-part broadcast episode breaks between its parts. Act
  breaks are found in the background for the channels that use them: chapter
  markers when a file has them, otherwise a fade to black and silence. The
  Schedule tab says how far the search has got.
- **Break reels.** An ident can be **Clips from a folder** — bumpers, promos,
  old commercials. Each break plays a fresh mix of them, and the channel's
  frosted glass covers whatever time they don't fill.
- **What aired.** The Guide tab has a **What aired** view (a day, a week or a
  month back) with the stream problems anyone watching would have seen, and
  episodes say how often and where they last aired. History is kept 90 days.
- **Weeks ahead.** The Guide tab lays the schedule out 2, 4 or 8 weeks ahead
  without saving anything: any day's programs, a search for a show, how late
  each block really starts, break time per day, and when each show goes back
  to an earlier episode.
- **Schedule warnings.** The Schedule tab points out the traps before they air
  — a block with no breaks running into an exact-time start, a collection with
  nothing to play, one shorter than its blocks' week, season 0 specials airing
  first, an exact-time start between the clock's lines — and says what to
  change.
- **Music channels.** A new **Music** library holds songs — audio files, read
  by their own tags first (title, artist, album, year, track, disc), then their
  folders and name — with their covers (the album folder's, or the one inside
  the file) and timed lyrics (a `.lrc` beside the song, or lyrics in its tags).
  A song has no picture, so it airs over a **now playing** screen: **Album**
  (the cover large over a blur of itself, the song, and a progress bar
  filling), or **Visualizer** (a spectrum drawn from the song as it plays). A
  channel's General tab picks one, and **If lyrics exist, show lyrics first**
  gives a song with timed lyrics a **Lyrics** screen instead — the line being
  sung lit, the rest scrolling past. The last 20 seconds of a song bring in the
  Up next card. Songs mix with music videos, shows and movies however a
  channel's collections have them.
- **Music videos, picked like shows.** A collection's search finds artists —
  every music video (or song) of theirs in one library, as they came out, and
  any added later — and single videos and songs, beside shows and movies. The
  smart filter gains **Music videos** and **Songs**, and its title search
  matches an artist too. A music video reads its Kodi `<musicvideo>` .nfo and
  its own tags, its title loses the YouTube noise ("(Official Music Video)",
  "[4K]", yt-dlp's `[id]`), and its picture is its own, its album folder's, or
  the cover inside the file (as yt-dlp and Pinchflat embed it); an
  `artist.jpg` pictures the artist. Its artist, album, title and year stay as
  its folders and name have them — the metadata only fills gaps. Music Videos
  libraries still on the default sources move to .nfo files and tags, and
  their videos are read again by a scan after the first start.
- **Music looked up online, free.** A music library can switch on
  **MusicBrainz** — the album a song is on, the year it first came out, its
  genres, and the album's cover from the Cover Art Archive — and a Music
  library **LRCLIB**, for timed lyrics. Neither needs a key; MusicBrainz is
  asked a request a second, each album once for all its songs, and passes over
  live bootlegs and compilations for the studio album. What the files say
  still comes first.
- **Extras live under their movie or show, as in Plex.** The scanner tells a
  movie's or show's extras apart — the Plex/Jellyfin extras folders inside its
  folder (`Featurettes`, `Trailers`, `Deleted Scenes`…), or a name like
  `Redux-featurette.mkv` — and files them with it: a movie's details list its
  extras (and an extra links back to its movie), a show's page lists its own
  apart from the episodes. The grid shows only the movies; its filter →
  **Unattached extras** finds any with no movie of their own. Deleted scenes
  numbered like episodes stop being episodes; a numbered episode in a generic
  folder like `Other` is still an episode. Season 0 reads **Specials**.
- **Specials and extras, channel by channel.** Libraries keep everything they
  find; each channel's **Collections** tab says whether whole shows, movies
  and smart filters bring in **Specials** (season 0) and **Extras** — both off
  to start with. A show's tile has its own Specials and Extras switch (a
  movie's, Extras), which goes by the channel until it's flipped. A show's
  extras air after its episodes; a movie's right after the movie, in every
  order. A special or an extra picked on its own airs either way, and the
  schedule warning about season 0 airing first leaves those shows' specials
  out in one click. A library that left anything out before is scanned once
  at the next start to find it again.
- **Movie and show pages, set as a TV station would set them.** A title
  opens its own page over the library's grid, beside the sidebar, so Back
  lands exactly where you were. Its backdrop runs full-bleed with the title
  as a network's lower-third — a **NEXT** or **LIVE** tally saying when it's
  on, the name in big condensed caps, its facts in the guide's mono — and the
  bug of the channel that airs it in the corner. **On air** draws that
  channel's hours around the airing as the guide does, with the title lit,
  lists what's coming up (a show's next episodes), and says when it was last
  on; a title no channel airs says so, with **Add to a channel**, which puts
  it in one of a channel's collections (that channel replans). Then its story
  and credits, what's on file, the cast as lower-thirds, and its extras. A
  show's seasons are a tuner's row of numbered buttons, its episodes a
  listing — code, name with its segments told apart, first air date, when it
  last aired, and a NEXT tally on the ones coming up. Extras and episodes
  TMDB has no picture for show a frame from the file. Missing files (an old
  copy of one that's there) are hidden until asked for. The quick look opened
  from the guide, the dashboard or search matches, and links on to the
  movie's or show's page.
- **A home for each library.** A movie or TV library opens on **Home**: what
  from it is **on air now** (with how far in, and what follows it), the next
  twelve hours of every channel that airs it, drawn as the guide draws them,
  what was just added, and **Off air** — how many of its titles no channel's
  collections bring in, by genre, with the grid of them a tab away — and the
  library by decade as a level meter. **All** is the poster grid as before.
  The Library page's cards say what's on now from each, and how much is off
  air. Page titles, section headings and tabs across the app take the same
  condensed broadcast type.
- **A–Z down the side of the grid.** In title order, a library's grid has a
  jump bar down its right edge: a letter (or a drag down the bar) goes to its
  first title, and the letter at the top of the grid lights as you scroll.
  Titles sort as they read — a leading "The", "A" or "An" set aside, as in
  Plex ("The Matrix" under M), as are case, accents and leading punctuation,
  and numbers go by value ("Rocky 2" before "Rocky 10"). The grid no longer
  lists files a scan found gone from disk.
- **A metadata agent like Plex's.** Each library reads its metadata from
  sources you order on **Sources**: Kodi/Jellyfin **.nfo files** (an .nfo
  that names an id matches by it), **the files' own tags**, and **TMDB** — the
  first to give a detail wins. Titles gain content ratings, taglines, studios
  and networks, directors, creators and cast; every episode gets its name,
  first air date, summary and a still. A file's own episode title is kept,
  and one whose name disagrees with TMDB's episode at its number (a cartoon
  split into its segments) goes without TMDB's details rather than showing
  another episode's. A name that only numbers its episode — a file's "Show
  12", TMDB's "Episode 16" — names nothing: a file with one takes TMDB's real
  name, and TMDB's never replaces a file's. A show can follow another of TMDB's **episode orders**
  (DVD, absolute, production…) from its menu; the files keep their numbers.
  The guide carries it all: credits, first-aired dates, genres, ratings.
- **TheTVDB, beside TMDB.** A second online source, with its own key (and a
  subscriber PIN for a user-supported key) under **Settings**. Every library
  reads it after TMDB, so it fills in what TMDB doesn't have — a movie or show
  TMDB has never heard of, a summary, a rating, an episode's name or still —
  and moved above TMDB on **Sources** it goes first. A title keeps a match on
  each; one source's match finds the title on the other by the ids it lists
  (TMDB names a show's TheTVDB id, TheTVDB its TMDB id) instead of a second
  guess by title, and follows it when you fix the first. Where the two number
  an episode differently, the first one's episode wins and the other's details
  are left off. A show can follow TheTVDB's **DVD** or **absolute** order too.
  Saving a first key looks every library's titles up there once.
- **A tidier frame.** The sidebar gained entries under its items — every
  channel, each library, the Studio and Settings sections — and took Live TV
  setup from the top bar; the server status moved to the top of the Logs
  page. The dashboard traded its greeting for the same header as every other
  page, page headers line up across the app, and icon buttons (the menu, the
  arrows, every close ×) are full size again instead of squeezed to a sliver.
- **Every page headed the same way.** The movie and TV pages' header — where
  you are above it, the name in big condensed caps, the page's own figures
  beside it, its tabs under a rule — heads every page now, each with what it
  knows: what's on and who's watching on the dashboard and the channel list,
  the program on now behind a channel's name in its editor, libraries, files
  and hours on the Library page, the server's state on Logs, streams and
  tuners on Settings.
- **One search box.** A library's page has no search box of its own: the one
  in the top bar names the library you're on, its first row — **Everything
  matching …** — narrows the grid, and the grid shows what it's narrowed to,
  with a × to show everything again. A movie found from the top bar opens its
  page.
- **Fix match, as in Plex.** A movie's details and a show's page have **Fix
  match**: choose TMDB or TheTVDB, search it by title and year, or paste a
  TMDB, TheTVDB or IMDb link, and pick the right one — a match you pick is
  kept through every refresh after, and the other source follows it. **Not
  there** leaves a title unmatched on one source; **Unmatch** takes every
  match away for good (home videos neither has), and **Refresh metadata**
  fetches one afresh. A library's filter lists what's **Unmatched** (on every
  source), and **Check matches** lists automatic matches whose year or title
  doesn't agree with the files — a remake matched to its original, a reboot
  to the 1991 show. **Fix them one by one** walks through either list in the
  Fix match dialog, a pick (or Skip) going on to the next.
- **A library's menu.** On its page and under Sources: **Scan**, **Force
  rescan** (every file read again, from scratch), **Match unmatched** and
  **Refresh all metadata**, which looks everything up again but keeps the
  matches you fixed. Deleting a library now asks first.
- **Deleted files go at the next scan, as in Plex.** A scan removes the files
  it finds gone from disk — with a show left with no files at all, their
  places in channels' collections, and a broadcast episode left with no
  parts; what already aired stays in the history. A file that moved (same
  name and size) keeps its row, as before. Nothing goes from a folder the
  scan can't read, or a library folder that comes up empty: a share that
  isn't mounted looks like every file in it gone, so those wait, out of the
  grid and off the air, for a scan that can read it — the bell says which
  folder.
- **Matched after every scan.** What a scan adds is looked up on TMDB (and
  TheTVDB) straight after it, when there's a key. A folder can name its match the way Plex and
  Jellyfin read it — `{tmdb-603}`, `{imdb-tt0133093}`, `{tvdb-73244}`,
  `[tmdbid-603]` — and the id no longer ends up in the title. A show whose
  folder year finds nothing is looked up without it, an exact title wins over
  a more popular near miss, and extras are never looked up as films.
- **Rename a show, or merge two spellings of one.** A show's page has
  **Rename** and **Merge into another show**. Both stick through every scan
  after: shows are now rows that episodes, collection picks and broadcast
  episodes point at, with the folder names they're filed under. A renamed
  folder carries its show along.
- **The logo is the same size on every show.** With "keep the logo on the
  picture" on, the corner logo was sized against the picture, so it shrank by
  a quarter on a 4:3 show. It's now a share of the frame, set in from the
  picture's corner.

- **The guide follows the schedule.** Change the rotation, a block, a
  collection's shows or order, or a show's broadcast episodes, and every
  affected channel rebuilds its guide from the next program on: what's on now
  finishes first, and each show carries on from exactly the episode it was up
  to. There's no Build or Rebuild any more — the Guide tab says where a change
  took effect. (The old Rebuild restarted from where the *built* guide ended,
  so it skipped up to a horizon's worth of episodes.) Changing the container's
  `TZ` rebuilds every guide at the next start, and a library scan that adds,
  removes or moves files updates the guides too.
- **A turn is never cut short.** A rotation item that plays N programs a turn
  finishes its turn across a guide top-up; before, a top-up that landed
  mid-turn moved straight on to the next item.
- **A collection that changes keeps its place.** A channel carries on from the
  program it had next when a collection grows or shrinks under it. Before, its
  place was a count, so a scan that added or dropped an episode moved every
  channel airing it in release or custom order — by several episodes in a big
  collection, or back to one it had just aired — and a show in a rotation that
  had come round again moved when it gained or lost an episode. Release order
  also plays an album's songs in track order.
- **A channel's General tab saves only what you changed.** It used to send
  every field, so saving a page left open put back whatever had been changed
  elsewhere since it loaded. It also follows changes made elsewhere now: a
  field you haven't touched shows the new value.
- **Watching a channel is TV mode.** Clicking a channel's picture (the
  dashboard, the channel list, a channel's **Watch** button) opens it in
  **Watch** instead of a preview window, and **Esc** comes back. The **Cast**
  button moved there too, and a cast TV follows your flips.
- **Settings, rebuilt.** Five sections — **Metadata**, **Channels** (how far
  ahead to build, audio language, the default watermark), **Streaming** (the
  stream format and the HDHomeRun tuner, now with its address to copy),
  **Encoding** and **Maintenance** — each laid out the same way: a setting's
  name and what it does beside its control, in titled groups. Encoding
  profiles open in the same rows, with Save always in reach.
- **TV mode.** **Watch** in the sidebar puts your channels full screen: flip
  with ↑/↓ or a swipe, type a channel number, ⌫ for the last channel, **G**
  for a channel guide with what's on now and next. A banner shows what's on as
  you tune in. **Instant flipping** keeps the channels either side running, so
  a flip lands on a live picture in a fraction of a second (at the cost of an
  encoder each).
- **Pages update themselves.** The dashboard, channel list, guide, Breaks tab,
  notification bell and library jobs update the moment something changes on
  the server, instead of each polling on its own timer.
- **Renamed folders keep their links.** A file that moved (same name and size,
  old path gone) keeps its place in collections, broadcast episodes and the
  guide, and when every file of a show now parses to a new title, its
  collection picks and broadcast episodes follow it.
- **Versioned database migrations.** Schema changes are now numbered
  migrations instead of a `db push` at every start. Before applying any, the
  server saves a copy of the database to `backups/` in the data folder; if a
  migration fails, it puts the copy back so the previous image still starts.
  Retired columns from earlier releases are dropped. An install on any version
  from 0.8.1 on upgrades in one step.
- **Checked before it ships.** CI now runs the server tests and replays the
  startup migration against databases from earlier releases (with rows in
  every table), and an image is only published if both pass.
- **One contract between server and app.** What each API write accepts and
  each read answers is defined once, shared by the server (which validates
  requests with it) and the web app (which is typed by it), including the
  up-next card's defaults, which had drifted apart.
- **Free, with a way to chip in.** MosaicTV stays free. The heart beside the
  bell in the top bar goes to its GitHub Sponsors page, for anyone who'd like
  to support it.

## 0.12.0 — Breaks, and what's on next (2026-09-26)

A Breaks tab for everything that plays between programs, a poster card for
what's on next, and streams that run a few seconds ahead of the schedule.

- **Breaks, in one place per channel.** Fillers used to be spread across a
  shared library in the Studio, a channel default, a picker per block, the
  Fillers tab and the watermark settings, with a hidden default station ident
  deciding what aired when nothing was set. Each channel now has a **Breaks**
  tab: its **idents** (what plays in a break) and where each one plays, when
  breaks happen, when the next break is and what it'll play, and a week map
  coloured by the ident each block plays. It warns you when an ident — or a
  whole channel's breaks — would never air.
- **Idents belong to their channel.** Each has a look (**Frosted glass**,
  **Spotlight** or your own clip), a logo that follows the block or stays the
  same, optional music, and **Plays during**: everywhere else, or only during
  certain blocks, picked one by one or by the logo they air with. Where several
  can play, breaks take turns in the list's order, and the turn carries on
  across a restart. Every channel keeps at least one "everywhere else" ident
  (a new channel starts with frosted glass made from its logo), so the default
  station ident setting is gone. Copy an ident from another channel, or send
  one to others; each copy is that channel's own.
- **A real preview.** The editor plays six seconds of the ident as it airs,
  with the real logo and music, rendered in a few seconds. The still,
  **Generate preview** and the stored preview clips are gone.
- **When breaks happen is set on Schedule.** A block's editor has **Start**
  (soft or hard) and **Leftover time** (off, at the end, or between programs)
  side by side under **Breaks**, and says which ident its breaks will play.
- **Music over the break.** A break's music plays from the top and straight
  through, instead of restarting with every loop of a 30-second clip, and the
  sound fades in and out. Changing the music rebuilds nothing.
- **Seamless loops.** Every generated look loops without a jump: Spotlight
  every 30 seconds, frosted glass every two minutes or so. Spotlight's gleam
  stays on its card.
- **No break waits on a build.** Idents are built ahead for every logo they air
  with, at the channel's own picture size, in the background and at low
  priority. Until a changed one is ready, another built ident stands in under
  its music. The notification bell follows each build.
- **Corner logo during breaks** is a switch per channel on its Breaks tab,
  instead of "Show on filler" in the watermark settings.
- **Studio is Logos, Music and Clips** — the raw material idents are made from.
  Each track and clip lists the idents that use it, and a clip that's in use
  can't be deleted out from under them.
- **Up next card.** The "coming up next" text caption is replaced by a card
  naming the next program: its poster, title, episode and episode title, year,
  genres and rating, and the time it starts (a movie shows its runtime).
  **Glass** is a frosted panel over the picture; **Broadcast** is a
  cable-network bar. Eight positions around the picture, each sliding in from
  its nearest edge, in three sizes; on a pillarboxed 4:3 show it stays on the
  picture. A broadcast episode gets one card for the whole episode, and music
  videos get a matching **Now playing** card. The settings preview draws your
  channel's actual next program as it airs, with its logo where the watermark
  sits. Existing caption settings carry over.
- **Streams run a few seconds ahead.** Each channel keeps an 8-second lead on
  its schedule: a cold channel is ready in under two seconds instead of about
  ten, and each next program has buffer in hand while its encoder starts. Dead
  air between blocks no longer races ahead of real time.
- **A broken file no longer loops.** A program that fails gets one more try on
  the CPU; after that — or when a file ends before its slot — the channel airs
  its breaks for the rest of the slot, and the next program starts on time.
- **Menus** open over their tile instead of being clipped inside it, and work
  from the keyboard.

### Upgrading

Fillers move onto channels the first time 0.12 starts:

- A filler several channels used becomes one ident per channel. One that was a
  channel's default *and* in some of its blocks is split in two, so every break
  picks from exactly what it did before.
- A channel that relied on the default station ident gets its own copy of it;
  one with nothing set gets a starter ident — the same frosted glass it aired
  before.
- A filler on no channel goes to the channel whose logo it was branded with,
  playing during the blocks that use that logo; one with no match is kept on
  your first channel, playing nowhere until you choose.
- Every ident is built at its channel's own size (the resolution setting is
  retired), the Studio's stored preview clips are deleted, and "Show on filler"
  becomes each channel's corner-logo switch.

Old links to a channel's Fillers tab land on its Breaks tab, and Studio →
Fillers lands on Clips.

## 0.11.0 — In your order (2026-09-23)

Rotations that follow your arrangement and keep each show's place, clearer
playback orders, a smoother and deeper frosted glass, notifications, and
casting from the preview.

- **Rotate shows follows your arrangement.** It used to take the shows A–Z,
  whatever order you'd dragged them into, so a rotation arranged Doug, Rugrats,
  Hey Arnold! aired Doug, Hey Arnold!, Rugrats. It now goes in the order you
  set, with shows pulled in by a smart filter after yours, A–Z.
- **Each show keeps its own place in a rotation.** A rotation used to track one
  shared counter, so adding a show sent every other show back several episodes
  (and removing one skipped them ahead). Now a new show starts at episode 1
  while the rest carry on, a removed show resumes where it was if you add it
  back, and reordering only changes whose turn is next. Existing rotations
  carry on from exactly where each show is.
- **Clearer playback orders.** The five choices have plain names and a line
  each on what they do, and the collection settings preview the first
  airings as you pick:
  - **Your order** (was "hand-picked order") — as arranged, each show's full
    run before the next.
  - **Release order** (was "in order") — oldest first: movies by year, each
    show's episodes in order. Its shows now follow your arrangement rather than
    A–Z.
  - **Rotate shows** — one episode from each show in turn, in your order.
  - **Rotate shows, mixed** (replaces "shuffle shows") — every show gets one
    episode per round, each round in a new random order, never the same show
    twice running. The old "shuffle shows" played a random show's entire run
    before moving on.
  - **Shuffle** — unchanged.
- **"What airs" previews the collection's actual order.** It always showed the
  collection in "in order", whatever it was set to.
- **Frosted-glass fillers scroll smoothly.** The logos behind the glass moved
  in a stutter — still for one frame, two pixels the next — because the scene
  was composited in a colour format that snaps every position to an even
  pixel. It's composited at full colour now, and the rows glide an even
  distance every frame.
- **Drifting lights instead of the rotating background.** Out-of-focus lights
  rise slowly behind the glass at three depths — small and faint far back,
  large ones drifting in front of the logo rows — for a sense of depth and
  movement. The background colours no longer spin.
- **The divider is optional.** Frosted glass no longer draws the seam between
  the two halves unless you tick **Divider between the halves**. Existing
  frosted fillers regenerate in the new look, without the divider.
- **Click a filler's still to enlarge it.**
- **Notifications.** A bell in the top bar follows background work — filler
  generation, library scans and metadata fetches — with live progress, and
  pops up a message when each finishes, wherever you are in the app.
- **Cast from the channel preview.** A Cast button sends the channel to a
  Chromecast or Google TV from Chrome or Edge, and to AirPlay from Safari.
  Chrome only casts from an HTTPS page; on plain http the button explains
  what's needed.
- **"Connect a player" is now "Live TV setup"**, so it no longer looks like
  a casting button.

## 0.10.1 — Frosted glass that looks like glass (2026-09-23)

- **Frosted glass that looks like glass.** The frosted-glass filler was
  frosted so heavily that the logos behind it were just smudges. Now the frost is
  light enough to recognise them through, with a more heavily frosted band
  across the middle so your logo still reads cleanly in front. The glass has
  real texture: a slight ripple the logos slide through, a fine grain, a soft
  glow where bright colours scatter, reflections, and a glint of light that
  sweeps across every few seconds. The two panes meet at a seam with a
  shadowed groove and a lit edge, and the logos in front float on a soft
  shadow. Existing frosted fillers rebuild in the new look on their own.
- **Smoother, faster frosted fillers.** The scrolling logos now glide at an
  even pace. Before, the background ran at 25 frames a second inside a 30 fps
  clip, so every sixth frame repeated and the scroll stuttered slightly. A
  frosted filler also generates about a quarter faster, and a preview still
  renders in about a second.

## 0.10.0 — Room to work (2026-09-23)

Channels and the guide on one page, Studio and Settings rebuilt as workspaces,
faster artwork, and a layout that fits any screen.

- **Channels and the TV guide are one page.** Your channels sit four to a row
  at the top, with the full guide right beneath them — spans, zoom and "Now"
  included. The old TV Guide address and the dashboard's "Full guide" link land
  on it.
- **Collections as posters.** A channel's collections open as a list beside the
  selected one, whose members are a poster grid — a show, a season or a movie,
  each with its artwork, year and episode count — instead of a row of tags.
  Drag to reorder, hover to remove; name, order, logo and smart filter moved
  into a Settings dialog, and "What airs" previews the order. A season shows
  its own TMDB poster rather than the show's.
- **Library artwork loads fast.** Tiles and rails ask for a thumbnail sized to
  the tile instead of the full-size poster — a 4 MB local poster becomes a few
  KB — resized once and cached on disk, and TMDB art is fetched at the matching
  size. The random mosaics are unchanged; they just arrive quickly.
- **Studio is an editing suite.** Logos, Audio and Fillers share one layout: a
  section rail, a grid of cards, and an inspector beside it (a dialog on
  smaller screens). A logo's inspector previews its watermark live over a
  frame from your library, in 16:9 or 4:3. Audio tracks play in place and show
  which fillers use them, filler clips preview on hover, and uploads go
  through one drag-and-drop dialog.
- **Settings fill the screen.** The same section rail, with cards laid out
  side by side on a wide screen. Metadata can now fetch or fully re-match a
  library from the page (re-match was API-only), the default watermark has a
  live preview, encoding profiles are a list beside their editor, and
  Maintenance gains an About card with version, uptime and links to the docs.
- **Responsive from phone to 4K.** Every page was checked at phone, tablet,
  laptop, 1080p and 1440p widths: nothing runs off the side of a phone
  anymore, headers and toolbars wrap instead of squeezing, and big monitors
  use their width — wider pages, more cards per row — instead of a narrow
  column. The sidebar starts collapsed on smaller laptops.
- **Dialogs sit above everything.** A dialog opened from inside a page could
  slide under the sticky top bar, hiding its title and close button.

## 0.9.0 — A control room, not a config file (2026-09-22)

A redesign of the whole web app, and a few features that came with it.

- **A new look throughout.** Self-hosted Inter and JetBrains Mono (nothing
  fetched from a font CDN, so a LAN with no internet renders the same), a
  professional icon set, deeper graphite surfaces with a violet accent, and a
  red tally light for anything live. Every page, dialog and control picked it
  up from one set of shared components.
- **A dashboard that shows what's on.** Each live channel is a card over the
  current program's artwork — its TMDB backdrop, or its poster — with a
  progress bar, time left and what's next. Click the picture to watch.
- **A real TV guide.** New **TV Guide** page: every channel on one time axis,
  with the channel column and time ruler pinned, a red now-line through every
  row, 12/24/48-hour spans, three zoom levels, and a title that stays readable
  while a long program scrolls by. Click a program for its details. The
  dashboard and each channel's Guide tab use the same grid (the old strips each
  scrolled separately).
- **Connect a player**, in the top bar: the M3U, XMLTV and HDHomeRun addresses
  with copy buttons, and step-by-step setup for Jellyfin, Plex, Emby and VLC.
- **Search your library from anywhere.** The search box (Ctrl/⌘ K) now finds
  shows and movies as well as pages, channels and settings.
- **Channels as cards**, filterable by on-air and draft, with watch, schedule,
  guide and delete in each card's menu. New channels start in a dialog.
- **Library pages built for browsing.** Library cards are a mosaic of their own
  posters, with a "Recently added" or "Top rated" shelf beneath. Grids have
  search and sort (title, newest, recently added, rating) and load as you
  scroll. Shows open on a full-width backdrop with rating, genres and runtime;
  the detail dialog leads with the artwork.
- **Settings in a sidebar**, Studio's logos and fillers as proper cards, and a
  redesigned first-run checklist.
- **Styled confirmations** replace the browser's grey pop-ups, and deleting a
  logo now asks first.
- **Works on a phone**: the sidebar becomes a drawer and the guide narrows its
  channel column.
- **Artwork works offline.** Show posters and backdrops are served through
  MosaicTV's own TMDB cache instead of loading from image.tmdb.org in the
  browser.
- **A failing request can no longer restart the server.** An error thrown in
  any API handler used to go unhandled, and Node exits on that — dropping every
  stream. It's now logged and answered with a 500.

## 0.8.5 — "Coming up next" that shows up (2026-09-22)

- **"Coming up next" works for movies.** The default template,
  `Coming up next: %showtitle% — %episodetitle%`, fills both tokens from an
  episode — and a movie has neither, so before a movie the caption read a bare
  "Coming up next", naming nothing. `%showtitle%` now names the film for a
  movie (unless the template already does with `%movietitle%` or `%title%`),
  empty brackets like `(%year%)` drop out, and a caption whose tokens all come up
  empty is skipped rather than shown blank.
- **Caption and logo edits reach the screen immediately.** Both are burned in
  when a program starts, so a change used to wait for the next program — on a
  movie channel, up to two hours of "the setting does nothing". Saving now
  re-encodes what's on air from where it is. Only a change to the caption or
  logo does this; renaming a channel or editing its schedule doesn't touch the
  stream.
- **The caption looks past station breaks.** It only appeared when the very
  next item was a program, so with filler between programs it never showed. It
  now names the program after the break.
- **Save sits below the caption settings.** On a channel's General tab the Save
  button was above the "Coming up next" section, which scrolls it out of view
  as soon as you tick the box — easy to configure a caption and leave without
  saving. Save is now at the bottom of the form, with an *Unsaved changes*
  marker beside it.
- **A caption fade of 0 means no fade.** "0 = pop" was stored as the 0.5s
  default, since the check treated zero as missing.
- **Remakes get their own TMDB match.** The movie search filtered by TMDB's
  `year`, which matches any release that year — re-releases included — so the
  2010 *A Nightmare on Elm Street* and the 2019 *The Addams Family* took the
  originals' descriptions and posters. It now searches the film's first
  release year, falling back to the loose match. Titles already matched keep
  their old match until a forced re-fetch (`POST /api/metadata/<id>?force=1`);
  the Metadata button only fills in what's missing.

## 0.8.4 — Fix: 0.8.3 could not start on an existing install (2026-09-22)

- **Fixes a 0.8.3 upgrade that stopped the container from starting.** 0.8.3
  added `Logo.updatedAt` as a required column with no default. The entrypoint
  runs `prisma db push` before the server starts, and SQLite cannot add a NOT
  NULL column with no default to a table that already has rows — so on any
  install with logos, push aborted and MosaicTV never came up:

  > Added the required column `updatedAt` to the `Logo` table without a default
  > value. There are 8 rows in this table, it is not possible to execute this
  > step.

  The column now defaults to the current time, so it backfills. **Do not run
  `--force-reset`** as that message suggests — it drops the database. Pull
  0.8.4 and start normally; your data is untouched, existing logos simply get
  today's date as their last-changed time.
- A schema test now fails the build if an `@updatedAt` column is ever added
  without a default again.

A fresh install was unaffected, as were 0.8.2 and earlier.

## 0.8.3 — Pick your audio, swap your logos (2026-09-22)

- **Channels can prefer an audio language.** Files that carry several audio
  tracks used to air whichever one came first, which on a lot of anime rips is
  the original language or a dub you didn't want — a Cowboy Bebop episode here
  lists two Italian tracks before English. Settings → Streaming → **Audio
  language** sets the preference for the instance, and a channel's General tab
  can override it, so a subtitled anime channel can keep Japanese while
  everything else runs English. A file with no track in that language plays its
  first track rather than going silent. **The default is English**, which is a
  change for anyone whose files led with another language — choose *First
  track* to keep the old behaviour.
- **Replace a logo's image without recreating it.** Studio → Logos →
  **Replace** swaps the picture while keeping the logo's id, name and watermark
  settings — so every channel, block and collection already using it keeps
  using it, instead of needing to be repointed at a new upload. The old file is
  deleted, and the new one shows immediately rather than after the image cache
  expires.
- **Idle channels keep a full guide.** An hourly sweep now tops up every
  channel to the schedule horizon, not just the one being watched. Before this,
  a channel nobody tuned to ran off the end of what was last built and silently
  lost its listings — the XMLTV feed publishes only what exists. Nothing to
  configure; it uses the same horizon setting.

## 0.8.2 — A guide that stays ahead (2026-09-22)

- **Choose how far ahead channels build: 1 day, 2 days, 3 days or a week.**
  Settings → Streaming → **Schedule horizon**. A channel used to build only 4
  hours ahead while it streamed, which is all the guide a player could ever
  show — the XMLTV feed publishes what has been built and nothing more. The
  floor is now a full day, the default 2 days.
- **Channels top up at the halfway mark instead of the last minute.** The
  refill used to wait until under 30 minutes of timeline was left, so listings
  thinned to the next couple of programs before they filled again. A channel
  now rebuilds once less than half its horizon remains, and so never publishes
  less than half of it while anyone is watching.
- **The Build button says what it will build.** It follows the horizon ("Build
  2d") rather than always claiming 48 hours, and the same setting is the
  default for `POST /api/channels/:id/build` when no `?hours=` is given.

Note: a channel nobody is watching still keeps whatever was last built —
nothing rebuilds it on a timer yet. Press Build on its Guide tab, or watch it
for a moment, to bring it current.

## 0.8.1 — Rotations that keep every show (2026-09-22)

- **A rotation no longer thins out to whichever show has the most episodes.**
  "Round-robin across shows" dropped a show from the rotation the moment its
  last episode aired, handing its slot to the shows that still had episodes
  left. A block pairing a 19-episode show with a 200-episode one would start
  balanced and decay until the long show was playing alone. Every show now
  returns to its first episode and keeps its turn, so the split stays even for
  as long as the channel runs. Chronological, shuffle and shuffle-by-show are
  unchanged.
- **Release tags no longer leak into the guide.** Quality tags were only
  stripped from a title when the whole parenthetical was a single token, so
  "(HD)" came off but "(Bluray-1080p x265)", "(480p x265 EDGE2020)", "(MPEG2)"
  and "(XviD)" rode along into the channel guide. A parenthetical is now
  removed when everything inside it is release metadata — resolution, source,
  codec, audio, and a release group's tag next to them. Parentheticals that
  carry meaning are left alone: "(Unaired Pilot)", "(Colorized)", "(Director's
  Cut 1992)", the "(US)" in a show's name, and the "(1)"/"(2)" that number a
  two-parter.
- **A re-scan picks up parser fixes without re-probing your library.** An
  ordinary scan skipped unchanged files outright, so a better title only
  reached items you had re-added. A scan now also compares the name it parses
  against what is stored, and rewrites the row from the cached probe when they
  differ — no ffprobe pass, no forced re-scan. Scan your libraries once after
  updating to clean up the titles above.

## 0.8.0 — A bigger filler studio (2026-07-22)

- **Fillers render at 1080p by default, with a resolution choice per filler.**
  Generated idents were always built on a 720p canvas and then upscaled to
  whatever the channel outputs — soft on a Full-HD channel. Each filler now
  carries a resolution (720p · 1080p · 1440p, new default 1080p), so the source
  is as sharp as the channel it airs on. Playback still scales to the channel
  profile; a higher source only removes the upscale. Existing fillers move to
  1080p and rebuild themselves the next time they're warmed.
- **A second polished ident: Spotlight.** A calmer counterpart to the frosted
  glass look — the channel logo on a softly lit glass card with a gleam that
  sweeps across it, the MosaicTV wordmark resting below a hairline divider.
  Pick it under a filler's **Visual**, same as frosted.
- **A logo size control for the branded styles.** Frosted and Spotlight (and the
  retired logo styles) take a **Logo size** slider, 40–200%, so a small
  wordmark can be brought up or a busy logo eased back without editing artwork.
  It scales the channel logo only — the MosaicTV mark stays put.
- **Preview a still frame before committing to a full clip.** The filler form
  has a **Preview image** button that renders a single frame of exactly what
  would air — style, logo, size and resolution — in a second or two, so you can
  judge the look without waiting on (or generating) a whole clip. The frame is
  streamed straight to the browser and never written to your library.
- **Deleting or restyling a filler now clears the clips it left on disk.**
  Removing a filler from the Studio used to delete the preview asset but leave
  its cached renders (one per channel logo, duration and resolution) piling up
  in the data directory. Those are now swept when a filler is deleted or its
  look is changed, and orphaned still-preview frames are cleared at startup.

## 0.7.5 — Streams pace to real time (2026-07-22)

- **Programs no longer race ahead of the clock and leave the channel sitting on
  a station ident.** 0.7.4 stopped a program that finished early from replaying
  its own ending, but that treated the symptom: a program whose encoder ran
  faster than real time still burned through its entire slot in seconds, and the
  rest of the slot was filled with the looping ident — once, more than twenty
  minutes of it after a short game show, with the next block starting late. Each
  program (and the ident itself) is now paced to real time as it encodes, so it
  plays for its full slot and the 0.7.4 hold goes back to being the rare safety
  net it was meant to be. (The encoder used to be held back only by how fast the
  player pulled frames from it. On the shared HLS stream, which writes segments
  to disk, nothing pulled back — so a cheap-to-decode episode could encode more
  than 20x faster than real time and run its whole slot out in under a minute.
  Measured: a clip that encoded in ~5s unpaced now takes its full ~60s.)
- **Smoother playback across program boundaries — most visibly on stricter
  players like Chromecast.** The seams between programs were where the stream
  stalled; a Chromecast casting the Jellyfin live-TV tuner is the least forgiving
  of that and could fail to load a channel where a phone or browser rode through.
  Pacing the encoder removes those stalls at the seams. The picture itself was
  always fine — the breaks only ever happened at the transitions.

## 0.7.4 — No replayed episode endings (2026-07-22)

- **A program no longer re-airs its own ending when its encoder briefly outruns
  the clock.** Each program is encoded on demand and paced to real time by the
  channel's outer stream; if a program happened to finish a little ahead of its
  scheduled slot, the stream looped back onto that same slot and re-served the
  program's tail — so a viewer saw the show reach its credits, cut to black, then
  resume near the end and play through the credits a second time before the next
  program began. (Seen on a 10-bit HEVC Rugrats double-episode that ran ~5
  minutes ahead on the shared HLS stream; the source file was intact — the
  encoder had simply raced the meter.) The stream now remembers when a program
  runs to a clean finish and, if it's asked to air that same slot again before
  the wall clock has reached its end, holds the remainder instead of replaying —
  so the schedule stays put and the next program still starts on time. The same
  guard also covers a file that is genuinely shorter than the slot it was given.
- **A slot held that way plays the channel's station ident, not black** — the
  frosted-glass logo card, looped for the remainder of the slot, falling back to
  black only if the ident can't be built.

## 0.7.3 — Broadcast episodes (2026-07-22)

- **Segments that aired as one program can be grouped into a single broadcast
  episode.** Shorts-based cartoons — Dexter's Laboratory's three segments, 2
  Stupid Dogs — were scanned as separate files and played, shuffled and listed
  as separate programs. On a show's season you can now open **Group broadcast
  episodes** and fold the parts that aired together into one unit: they play
  back-to-back, count as a single program to block-packing, shuffle and the
  guide, and show as one entry. Grouping is metadata only — your files keep
  their real S/E numbering and nothing on disk is touched — and a **Suggest
  groupings** pass packs consecutive episodes toward an 11/22/30-minute slot to
  start from.
- **A broadcast episode can borrow a segment from another show.** Some blocks
  wove a short from a different series in — a Secret Squirrel short inside 2
  Stupid Dogs. **Add segment from another show** searches the whole library and
  drops the chosen short into the running order, where you reorder it against
  the rest. It then plays inside that broadcast episode wherever the host show
  airs.
- **You can see what's grouped without re-opening the editor.** A season's
  episode list now marks each grouped file — *Broadcast ep 3 · 1/2* — and a
  borrowed short renders inline, indented beneath the episode it followed, so
  the full running order reads at a glance instead of only inside the editor.
- **A show tells you when its episodes air inside other shows.** Viewing Secret
  Squirrel, a banner and a per-episode **Airs in 2 Stupid Dogs** badge now flag
  the shorts that only air woven into another series' broadcast — the reverse of
  the borrowing you set up on the host, so a borrowed short is visible from both
  sides.
- **A short borrowed into more than one show airs inside each.** Reusing the
  same segment across two hosts — Secret Squirrel in 2 Stupid Dogs *and* a
  custom block built around Dexter's Laboratory — now plays it in both, rather
  than the schedule silently dropping it from the second. An episode a broadcast
  episode has already claimed still won't also air loose on its own, so a
  grouped multi-part episode never re-airs as its separate parts; and a borrowed
  short now wins over its standalone copy deterministically instead of the
  outcome depending on rotation order.

## 0.7.2 — Read-rate cushion detection (2026-07-21)

- **The read-rate cushion is detected per option, so ffmpeg 7.1 actually gets
  it.** 0.7.1 added the missing `-readrate` but still probed
  `-readrate_initial_burst` and `-readrate_catchup` as a pair — and Debian
  trixie's ffmpeg 7.1 doesn't ship `-readrate_catchup` at all, so the combined
  probe failed on the option that isn't there and the burst was dropped along
  with it. The two are now probed independently: this ffmpeg has the initial
  burst, so streams get their connect-time cushion, and it simply skips the
  catch-up rate it lacks. The probe also logs ffmpeg's own error when it
  rejects an option, so the next mismatch says *why* instead of a bare "lacks"
  line.

## 0.7.1 — Plex-direct tuner (2026-07-21)

- **ffmpeg 7.x is recognized as supporting the connect-time read-rate burst.**
  The capability probe tested `-readrate_initial_burst` / `-readrate_catchup`
  without the `-readrate` they qualify. ffmpeg 6.1 quietly ignored that
  combination; 7.x rejects it outright, so the probe exited non-zero and every
  stream fell back to plain read-rate — the very trixie image built to *gain*
  the burst cushion was detected as lacking it. The probe now sets `-readrate`
  the way the streaming path does — necessary, but as it turned out not
  sufficient on its own (see 0.7.2).
- **The log says which stream each line belongs to.** With two people watching,
  every ffmpeg exit and stall warning read as though it came from the same
  place. Each viewer connection now gets a tag — `V3 Plex`, `V4 Jellyfin`,
  identified from the player's own User-Agent — carried through everything that
  session does, including the per-item encodes the outer ffmpeg fetches back
  over loopback. Click a tag in **Logs** to follow just that viewer, or pick one
  from the new stream filter. Shared-HLS channels log under `HLS ch5` instead,
  since that encoder genuinely is shared, with a line when a new client joins
  it.
- **Container load is logged every minute.** The resource graph only lives in
  memory, so a downloaded log said nothing about what the box was doing when the
  freeze happened. CPU (average and peak over the minute), memory against the
  container's limit, the live ffmpeg count, and who was watching now go into the
  log itself. A healthy beat is a debug line so it doesn't crowd the view; it's
  raised to info when CPU is near saturation or memory near the limit. Idle
  minutes are thinned to one line every five.
- **Debug lines are hidden until you ask for them**, behind an *Include debug*
  switch in **Logs** — they're always recorded, they were just burying the lines
  that matter. **Copy all** and **Download** now hand over the entire log
  regardless of any filter, so a filter you forgot about can't quietly withhold
  the line that explains the bug.

- **Plex can add MosaicTV directly — no Threadfin.** Plex's Live TV wants an
  HDHomeRun tuner rather than a raw M3U, which meant running Threadfin or xTeVe
  purely to translate. MosaicTV now answers the tuner protocol itself
  (`/discover.json`, `/lineup.json`), so you point Plex's "enter the address
  manually" box at it and the channels come straight in. Emby accepts it the
  same way. There's no broadcast discovery, so it won't show up in a device
  scan — add it by address. The tuner always hands out MPEG-TS regardless of
  the streaming mode, since a tuner URL is a raw transport stream by contract
  and Plex won't tune anything else. **Settings → Streaming** shows the tuner's
  device ID and lets you set its name and how many simultaneous streams it
  advertises — the name is worth setting if you run two instances, which would
  otherwise both show up in Plex as "MosaicTV", and the count matters because
  Plex stops playback once it runs out of tuners. Threadfin still works if you
  want its remapping and filtering.

- **Collections play in the order you arrange them.** Members were stored with
  a position that nothing ever read — the resolver re-sorted everything
  alphabetically, so adding *Rugrats, Doug, Hey Arnold* always aired Doug first.
  Members are now draggable and there's a **hand-picked order** playback mode
  that airs them in your sequence, each show expanded into its own episodes.
  The other orders are unchanged.
- **Shuffle actually reshuffles.** It was seeded once per channel+collection, so
  a collection played through twice repeated the identical running order
  forever. Each pass now gets its own deal. It stays derived from the playback
  position rather than stored, so guide rebuilds still reproduce the timeline
  exactly and your place in a collection survives restarts.
- **A new "shuffle shows" order** puts the shows in random order while keeping
  each one's episodes in sequence — a marathon of one show, then a marathon of
  another, with the running order re-dealt each pass.
- **Collections carry their own playback order.** Rotation items and time blocks
  now default to *collection default* instead of making you pick an order at
  every slot; five day-blocks of "Snick" need it set once. Overriding a single
  slot still works.
- **Collections can hold a season or a single episode**, not just whole shows
  and movies — which is what makes a hand-picked running order worth having (a
  "best of" marathon). The member search offers all four.
- **"Rotate shows" no longer starves a show that shares a collection with a pile
  of movies.** Movies each counted as their own show in the round-robin, so one
  show plus fifty movies gave the show 1/51 of the airtime instead of half. They
  now share a single turn.
- **Collections have a Preview** listing what they resolve to in their own
  order, so you can check a hand-picked arrangement without building a guide.
  Listing collections also stopped issuing a query per member show.

- **The navigation is six destinations in three groups.** Two pairs of nav items
  were the same idea under different names: **Browse** showed what was indexed
  and **Libraries** managed the folders it came from, so they merged into
  **Library** with *Browse* and *Sources* tabs. **Media** became **Studio** —
  "media" also meant the media in your library — and absorbed the **Logos** page,
  which had its own route but never appeared in the nav. Everything is grouped
  now: *Broadcast* (Dashboard, Channels), *Content* (Library, Studio), *System*
  (Logs, Settings). Old links still work: `/browse/3/show/Foo` keeps its ids and
  lands on `/library/3/show/Foo`.
- **⌘K / Ctrl-K jumps to anything** — pages, settings and studio tabs by what
  they do rather than what they're called ("backup" finds Maintenance, "bumper"
  finds Fillers), plus every channel and library by name. There's a Search button
  in the sidebar carrying the shortcut, so it's findable without knowing it.
- **The Dashboard leads with the setup checklist** until it's complete, instead
  of putting it below three panels of zeroes on a fresh instance. It shows
  progress and marks the next actionable step; once you're broadcasting it
  disappears and the live guide takes the top slot.
- **Tabs are linkable.** Tab state across Settings, Studio, Library and the
  channel editor lives in the URL hash, so a tab survives a reload and can be
  linked to. One consequence: leaving a tab discards an unsaved form on it.
- **The sidebar says whether you're on air** — how many channels are live and
  how many people are watching, from anywhere in the app.
- Descriptions throughout moved out of paragraph-length preambles into hints
  attached to the control they explain, empty states now say what the thing is
  and offer the next step, and pages show skeletons while loading instead of
  popping in.

- **Fillers are manageable from one place.** A block's filler mode moved off
  the Schedule tab's block form (where it was an unlabelled dropdown) onto the
  channel's **Fillers** tab, next to the clips it governs, and saves on its own.
  The tab now warns when nothing on the channel opens a filler slot at all —
  previously you could assign fillers to a rotation-only channel and silently
  get nothing on air. **+ New filler** builds one and assigns it without a trip
  to the Studio page and back.
- **Filler previews are branded correctly.** Generating a preview read the
  Filler row's own channel/block, which the shared-library migration nulls, so
  every generated clip came out with the bundled mark instead of the channel
  logo it airs with. Previews now brand from an explicit **Preview as** channel,
  falling back to wherever the filler is assigned.
- Editing a filler discards its generated clip instead of leaving a preview of
  the old settings, generated clips are badged `generated` on the Studio page
  and no longer offered as a "custom clip" source, and deleting one clears the
  filler's reference to it.
- **One Fillers tab instead of two.** "Filler clips" and "Fillers" merged: an
  uploaded clip was only ever readable through a filler that pointed at it, so
  uploading now creates that filler in the same action. Leftover uploads nothing
  points at are listed under a collapsed *Unused clips* disclosure, and deleting
  a custom filler takes its clip with it unless another filler shares it.
- **Generation survives leaving the page.** It always ran on the server, but the
  progress bar was local state, so navigating away made a running build look
  stopped — and coming back offered "Generate" again. The server now exposes its
  job list (`GET /api/fillers/generating`), the page resumes any build in flight
  on mount, and the bar carries a percentage.
- Docs corrected: the gaps *between* blocks on a blocks-only channel are dead
  air, not filler, and the retired filler styles are documented as retired.

- **Container load chart** on the Dashboard — CPU and memory sampled every 3s
  from the container's cgroup, graphed over the last 5/15/60 minutes with a
  marker at every playout change (episode, filler, music video). Sampling runs
  continuously and transitions annotate the timeline, so a step change in load
  can be attributed to the item that caused it rather than to the encoder spawn.
  Exposed at `GET /api/metrics`.

## 0.7.0 — Scale & polish (2026-07-20)

- **Shared HLS output** — one transcode per channel instead of one per viewer,
  the biggest gap vs ErsatzTV. A single long-lived encoder muxes the channel
  into rolling segments served to everyone; it starts on first request and is
  reaped 30s after the last viewer leaves.
- **Selectable streaming mode** — **Settings → Streaming** picks what the M3U
  advertises: shared HLS (recommended for multiple viewers) or per-client
  MPEG-TS. Both endpoints stay live either way; the default stays MPEG-TS.
- **Multi-vendor hardware acceleration** — beyond NVENC to Intel QuickSync,
  VAAPI, AMD AMF, and Apple VideoToolbox. Support is *functionally probed* (a
  real test encode on your host), so an encoder that's listed but unusable
  falls back to CPU instead of breaking the stream. Hardware decode stays
  NVIDIA-only (NVDEC).
- **Subtitle burn-in** — a per-profile toggle renders the source's first
  embedded subtitle track into the picture, sized for the output resolution.
- **Music videos** — a `music` library type that parses Artist/Album/Title
  layouts, plus an on-screen lower-third chyron naming the track as it starts
  and "Artist – Title" programme entries in the guide.
- The version reported on the Dashboard now comes from `package.json` rather
  than a hardcoded constant that had drifted behind releases.

## 0.6.0 — MosaicTV (2026-07-19)

- **Rebranded MeSatzTV → MosaicTV**: new name, logos, favicons, image
  (`ghcr.io/tronvondoom/mosaictv`), and repository.
- **GPL-3.0 license** — MosaicTV is now properly open source.
- **Ready to share**: full user documentation under `docs/`, GPU made
  optional in the Docker/Unraid defaults (CPU encoding out of the box,
  NVIDIA opt-in), folder picker clamped to the media root.
- Getting-started onboarding on the Dashboard for fresh installs.
- ⚠️ Migration from a MeSatzTV install: rename `mesatztv.db` →
  `mosaictv.db` in your data folder (plus any `-wal`/`-shm` files) before
  starting the new image.

## 0.5.x — Streaming, filler & polish (2026-07)

- Live MPEG-TS streaming per channel (`/iptv/channel/N.ts`): normalized
  transcode, mid-program tune-in, real-time pacing, per-client streams.
- ffmpeg concat-demuxer pipeline for seamless segment transitions.
- NVIDIA support: NVENC encoding, NVDEC decoding (per-codec capability probe),
  automatic CPU fallback.
- Per-channel **encoding profiles**: resolution, fps, quality ladder, preset,
  deinterlacing, scaling, audio settings, loudness normalization.
- **Station-ID filler**: between/end distribution inside blocks, hard-start
  gap filling; generated styles (frosted, logo wall, pulse, animated, retro,
  vintage) + custom clips, per channel and per block, with audio bake-in.
- **Watermarks**: permanent or intermittent with fades, four corners,
  size/margin/opacity controls; hidden during filler; per-block logo overrides.
- **"Coming up next" captions**, per channel and per block.
- **Logo library**: uploads, guide + watermark integration.
- Maintenance: one-click backup (.tar.gz), reset to clean slate, log viewer
  with download.

## 0.4.0 — Guide output (M4)

- M3U playlist (`/iptv/channels.m3u`) + XMLTV EPG (`/iptv/xmltv.xml`).
- Reverse-proxy-aware URLs; channel groups and logos in the guide.
- Rotate-shows playback order; blocks-only channels.

## 0.3.0 — Channels & scheduler (M3)

- Collections (hand-picked members + smart filters), channels with 24/7
  rotations and day/time blocks, hybrid playout engine with persistent
  positions, guide preview.

## 0.2.x — Library & metadata (M2, M2.5)

- Prisma/SQLite, ffprobe scanner with incremental re-scan and missing
  detection, Plex-style name parsing.
- Plex-style browser (shows → seasons → episodes), local artwork detection,
  TMDB metadata & posters.
- GHCR image pipeline, Unraid template.

## 0.1.0 — Deploy loop (M1)

- Repo, Docker image, Express + React skeleton, Unraid update flow.
