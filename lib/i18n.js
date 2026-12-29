// Semua teks aplikasi, dalam dua bahasa. Menambah bahasa: tambah satu entri di LANGS dan satu objek di MSG.
// Nilai bisa berupa teks dengan {parameter}, atau fungsi bila butuh bentuk jamak.
export const LANGS = { en: "English", id: "Bahasa Indonesia" };
export const DEFAULT_LANG = "en";
const n = (x, one, many = one + "s") => `${x} ${x === 1 ? one : many}`;

export const MSG = {
  en: {
    "meta.title": "Jamroom: listen to music together",
    // Beranda
    "home.h1a": "One room,", "home.h1b": "one playlist.",
    "home.lead": "Create a room, share the code, and hear the same song at the same second. Control it with commands like /play and /skip, or turn on 24/7 lofi radio.",
    "home.new": "Create a room", "home.newHint": "You become the DJ and get a code to share.", "home.create": "Create room", "home.creating": "Creating…",
    "home.joinT": "Join with a code", "home.ex": "Example: K7M2QX", "home.code": "Room code", "home.join": "Join room", "home.by": "Made by", lang: "Language",
    // Kepala room
    "top.copy": "Click to copy the room link", "top.copied": "Link copied", "top.copyHint": "Click the code to copy the link", "top.copyManual": "Copy it manually: {url}",
    "top.locked": "Locked", "top.lock": "Lock room", "top.unlock": "Unlock", "top.pin": "DJ PIN", "top.showPin": "Show DJ PIN", "top.dropDJ": "Leave DJ", "top.beDJ": "Become DJ",
    "top.pinWhere": "The room creator can see the PIN with the Show DJ PIN button", login: "Sign in", cancel: "Cancel",
    "room.bad": "Can't open this room", "room.gone": "The code is wrong, or the room hasn't been used for more than 7 days.", "room.back": "Back to home", "room.opening": "Opening room {code}…",
    // Panggung
    "now.none": "Nothing playing", "now.seeking": "Looking for an audio version…", "now.paused": "Paused", "now.playing": "Now playing", "now.empty": "The queue is empty", "now.hint": "Search for a song below, or turn on the lofi radio.",
    "now.live": "Live from {ch}", "now.by": "Requested by {by}", "now.votes": (p) => `${n(p.n, "vote")} to skip this song`, "now.join": "Join and listen", "now.fromYt": "This song is from YouTube. Find an audio version",
    "now.unblock": "Continue on this device", "now.back": "Back to playlist",
    "yt.held": "Your browser is hiding your YouTube sign-in from this site", "yt.ask": "YouTube is asking you to sign in",
    "yt.ff1": "Click the shield icon to the left of the address.", "yt.ff2": "Turn off Enhanced Tracking Protection for this site. The page reloads by itself.", "yt.ff3": "Click Join and listen.",
    "yt.cookies": "Allow third-party cookies for this site in your browser settings, then reload the page.", "yt.do": "Sign in to YouTube, then come back to this tab. The song is tried again automatically.",
    "yt.login": "Sign in to YouTube", "yt.notYet": "Not signed in? Sign in to YouTube", retry: "Try again", skip: "Skip",
    // Tab dan sisi kiri
    "tab.label": "Room sections", "tab.music": "Music", "tab.radio": "Radio 24/7", "tab.chat": "Chat",
    "radio.hint": "Bored of the playlist? Pick a station, audio only. Your queue is saved.", "radio.on": "On. Click to turn off", "radio.auto": "Start lofi automatically when the queue ends",
    "voice.title": "Listening · {n}", "voice.you": "you", "voice.idle": "not joined", "voice.name": "Your name", "voice.leave": "Stop listening",
    // Pencarian dan antrean
    "find.ph": "Artist and song title, or a YouTube, Spotify, or Audius link", "find.phYt": "Song title or YouTube link", "find.label": "Search for a song", "find.go": "Search", "find.busy": "Searching…",
    "find.src": "Song source", "find.audio": "Audio only", "find.allow": "Allow YouTube (small player in the corner)", "find.pick": 'Pick a replacement for "{title}"', "find.list": (p) => `${p.name} · ${n(p.n, "song")}`, "find.count": (p) => n(p.n, "result"),
    "find.none": '"{q}" has no free audio version. Try the artist first, then the title.', "find.all": "Add all", "find.yt": "Search on YouTube", "find.close": "Close search results", "find.swap": "Replace", "find.add": "Add",
    "q.title": (p) => `Queue · ${n(p.n, "song")}`, "q.filter": "Filter queue", "q.clear": "Clear", "q.seeking": (p) => `Looking for audio versions… ${n(p.n, "song")} left`,
    "q.onlyYt": (p) => `${n(p.n, "song is", "songs are")} only on YouTube, so ${p.n === 1 ? "it's" : "they're"} skipped.`, "q.loginPlay": "Sign in to YouTube to play", "q.playYt": "Play through YouTube", "q.purge": "Remove from queue",
    "q.empty": "No songs yet. Search above, then press Add.", "q.noMatch": 'No songs match "{q}".',
    "row.bad": "Can't be played", "row.wait": "Waiting for the radio", "row.na": "No audio version", "row.seek": "Looking for an audio version", "row.play": "Play", "row.pick": "Pick manually", "row.toAudio": "To audio", "row.pickHint": "Choose the audio version yourself",
    "row.up": "Move {title} up", "row.down": "Move {title} down", "row.del": "Remove {title}",
    // Bilah pemutar
    "bar.shuffle": "Shuffle queue", "bar.prev": "Previous song", "bar.next": "Next song", "bar.nextSt": "Next station", "bar.vote": "Vote to skip", "bar.pause": "Pause", "bar.play": "Play", "bar.pos": "Song position", "bar.vol": "Volume on your device", "bar.mute": "Mute", "bar.unmute": "Unmute",
    "loop.off": "Repeat off", "loop.track": "Repeat song", "loop.queue": "Repeat queue",
    // Chat
    "chat.title": "Chat and commands", "chat.a": "Type", "chat.b": "and a song title, or", "chat.c": "for 24/7 radio. Anything else is sent as chat.", "chat.only": "Only you can see this", "chat.ph": "Write a message or /command", "chat.label": "Write a message or a command", "chat.opts": "Command options",
    // Perintah
    "arg.q": "title or link", "arg.st": "station", "arg.n": "number", "arg.move": "from to",
    "cmd.play": "Find a song and add it to the queue", "cmd.yt": "Search on YouTube (shows the video, may ask you to sign in)", "cmd.skip": "Skip this song (a vote if the room is locked)", "cmd.pause": "Pause for everyone", "cmd.resume": "Resume the music", "cmd.lofi": "Turn on 24/7 radio", "cmd.playlist": "Turn off the radio, back to the queue",
    "cmd.queue": "Show the queue", "cmd.np": "Show the current song", "cmd.loop": "Repeat the song or the queue", "cmd.shuffle": "Shuffle the queue", "cmd.seek": "Jump to a time", "cmd.jump": "Play a song by its number", "cmd.remove": "Remove a song from the queue", "cmd.move": "Change the song order", "cmd.clear": "Clear the queue, this song keeps playing",
    "cmd.stop": "Stop the music and empty the queue", "cmd.volume": "Volume on your device only", "cmd.join": "Start listening", "cmd.leave": "Stop listening", "cmd.help": "List all commands",
    "say.ytOff": 'YouTube is off so there is no video or sign-in. Use /play, or tick "Allow YouTube" under the search box.', "say.playEx": "Add a title, for example: /play daft punk one more time", "say.noAudio": '"{q}" has no free audio version. Try the artist first, then the title.', "say.noAudioYt": '"{q}" has no free audio version. Try the artist first, then the title, or /yt {q}',
    "say.nothing": "Nothing is playing.", "say.seekEx": "Example: /seek 1:30", "say.noSeek": "You can't seek in a live stream.", "say.stations": "Stations: {list}", "say.radioOff": "The radio is already off.", "say.qEmpty": "The queue is empty.", "say.now": "now", "say.more": (p) => `…and ${n(p.n, "more song", "more songs")}`,
    "say.live": "Live stream", "say.by": "requested by {by}", "say.noNum": "There is no song with that number in the queue.", "say.moveEx": "Example: /move 5 2", "say.vol": "Your volume: {n}%", "say.volEx": "Example: /volume 50", "say.unknown": 'There is no "{c}" command. Type /help for the list.',
    // Pesan bot di chat
    "l.reconnect": "Reconnecting to {station}.", "l.stFail": "{from} can't be played. Switching to {station}.", "l.stGiveUp": "Radio turned off after 3 stations in a row failed. Check your internet connection, then turn it on again.",
    "l.endRadio": "The queue has ended. Continuing with {station}.", "l.end": "The queue has ended. Add more songs or turn on the lofi radio.",
    "l.add": '{by} added "{title}" (number {n}).', "l.addMany": (p) => `${p.by} added ${n(p.n, "song")} to the queue.`, "l.swap": '{by} replaced "{from}" with "{title}".', "l.fail3": "3 songs in a row failed, so the music is paused. Check your internet connection, then resume.", "l.bad": `"{title}" can't be played, skipped.`,
    "l.vote": "{by} wants to skip this song ({n}/{need} votes).", "l.toStation": "Radio switched to {station}.", "l.skip": '{by} skipped "{title}".', "l.voted": 'The room voted to skip "{title}".', "l.pause": "{by} paused the music.", "l.resume": "{by} resumed the music.",
    "l.loop.off": "Repeat is off.", "l.loop.track": "Repeating this song.", "l.loop.queue": "Repeating the whole queue.", "l.shuffle": "{by} shuffled the queue.", "l.remove": '{by} removed "{title}".', "l.clear": "{by} cleared the queue.", "l.stop": "{by} stopped the music and emptied the queue.",
    "l.radio": "{by} turned on {station}. The queue is saved and can be resumed.", "l.radioOff": "Radio is off.", "l.radioBack": 'Radio is off. Back to "{title}" at {at}.', "l.audioOnly": "Audio only: no video and no sign-in.", "l.ytOn": "YouTube is allowed. Its player stays small in the corner, and YouTube may ask you to sign in.",
    "l.purge": (p) => `${p.by} removed ${n(p.n, "song")} without an audio version.`, "l.autoOn": "Lofi radio will start when the queue ends.", "l.autoOff": "Automatic radio is off.", "l.onlyYt": '"{title}" is only on YouTube, so it was skipped.',
    "l.done": (p) => `Finished looking for audio versions: ${n(p.ok, "song")} ready, ${p.na} not available and will be skipped.`, "l.lock": "{by} locked the room. Only DJs control the music; everyone else can vote to skip.", "l.unlock": "{by} unlocked the room.",
    // Kesalahan
    locked: "The room is locked. Only a DJ can do this.", "e.server": "Something went wrong on the server. Try again.", "e.net": "Can't reach the server. Check your connection.", "e.find": "Search failed. Check your connection.", "e.create": "Couldn't create a room. Try again.", "e.noRoom": "Room not found. Check the code again.", "e.id": "Invalid ID.",
    "e.audius": "Audius is having trouble ({n}). Try again shortly.", "e.audiusLink": "That Audius link wasn't found.", "e.audiusPlay": "That link isn't a playable song.", "e.full": "The queue is full (maximum {n} songs).", "e.song": "That song isn't valid.", "e.noAudio": "This song has no free audio version.", "e.loop": "Repeat options: off, track, or queue.", "e.station": "That station isn't available. Try another one.", "e.action": "Unknown action.",
    "e.vercel": "Vercel can't keep data in memory. Connect a free Redis, or run it on your own computer (see the README).", "e.busy": "The room is busy. Try again.", "e.ytRefuse": "YouTube refused the request ({n}). Try again, or paste the video link.", "e.ytSearch": "YouTube is refusing searches right now. Try later, or paste the video link.", "e.ytNone": "No results. Try other keywords, or paste the video link.", "e.ytList": "The playlist is empty, private, or doesn't exist.", "e.ytEmbed": "The owner of this video doesn't allow playback outside YouTube.", "e.ytGone": "The video doesn't exist or is private.",
    "e.spotifyOne": "From Spotify, only single song links work (not albums or playlists).", "e.spotify": "That Spotify link isn't valid.", "e.many": "Too many attempts. Try again in 5 minutes.", "e.pin": "Wrong DJ PIN. The room creator can see it with the Show DJ PIN button.", "e.notDJ": "You aren't a DJ in this room.", "e.player": "The YouTube player didn't load. Check your connection or ad blocker.", "e.playerCode": "The YouTube player has a problem (code {n}). Try reloading the page.",
    "note.spotify": 'From Spotify: "{title}". Pick a version.',
    // Stasiun
    "st.lofi": "Lofi Beats", "std.lofi": "Mellow beats for studying and working", "st.chillhop": "Chillhop", "std.chillhop": "Instrumental chillhop", "st.hunter": "Lofi Hunter", "std.hunter": "A lofi mix from Brazil", "st.hotmix": "Lofi Hotmix", "std.hotmix": "Lofi hip hop", "st.klasik": "Classic Lofi", "std.klasik": "Instrumental lofi hip hop",
    "st.jazzhop": "Jazzhop", "std.jazzhop": "Jazz beats and nu-jazz", "st.jazz": "Jazz Café", "std.jazz": "Smooth jazz and lounge", "st.tidur": "Nature Sounds", "std.tidur": "For sleep and rest", "st.vapor": "Vaporwave", "std.vapor": "Retro and city pop",
  },
  id: {
    "meta.title": "Jamroom: putar musik bareng",
    "home.h1a": "Satu room,", "home.h1b": "satu playlist.",
    "home.lead": "Buat room, bagikan kodenya, lalu dengarkan lagu yang sama di detik yang sama. Atur dengan perintah seperti /play dan /skip, atau nyalakan radio lofi 24/7.",
    "home.new": "Buat room baru", "home.newHint": "Kamu menjadi DJ dan mendapat kode untuk dibagikan.", "home.create": "Buat room", "home.creating": "Membuat…",
    "home.joinT": "Gabung dengan kode", "home.ex": "Contoh: K7M2QX", "home.code": "Kode room", "home.join": "Gabung room", "home.by": "Dibuat oleh", lang: "Bahasa",
    "top.copy": "Klik untuk menyalin link room", "top.copied": "Link disalin", "top.copyHint": "Klik kode untuk menyalin link", "top.copyManual": "Salin manual: {url}",
    "top.locked": "Dikunci", "top.lock": "Kunci room", "top.unlock": "Buka kunci", "top.pin": "PIN DJ", "top.showPin": "Lihat PIN DJ", "top.dropDJ": "Lepas DJ", "top.beDJ": "Jadi DJ",
    "top.pinWhere": "PIN ada di layar pembuat room, tombol Lihat PIN DJ", login: "Masuk", cancel: "Batal",
    "room.bad": "Room tidak bisa dibuka", "room.gone": "Kode ini salah, atau room sudah tidak dipakai lebih dari 7 hari.", "room.back": "Kembali ke beranda", "room.opening": "Membuka room {code}…",
    "now.none": "Tidak ada musik", "now.seeking": "Mencari versi audio…", "now.paused": "Dijeda", "now.playing": "Sedang diputar", "now.empty": "Antrean kosong", "now.hint": "Cari lagu di bawah, atau nyalakan radio lofi.",
    "now.live": "Siaran langsung {ch}", "now.by": "Diminta {by}", "now.votes": "{n} suara untuk melewati lagu ini", "now.join": "Gabung dan dengarkan", "now.fromYt": "Lagu ini dari YouTube. Cari versi audio",
    "now.unblock": "Lanjutkan di perangkat ini", "now.back": "Kembali ke playlist",
    "yt.held": "Browser menahan login YouTube-mu di situs ini", "yt.ask": "YouTube meminta login",
    "yt.ff1": "Klik ikon perisai di kiri alamat situs.", "yt.ff2": "Matikan Enhanced Tracking Protection (Perlindungan Pelacakan) untuk situs ini. Halaman dimuat ulang sendiri.", "yt.ff3": "Klik Gabung dan dengarkan.",
    "yt.cookies": "Izinkan cookie pihak ketiga untuk situs ini di pengaturan browser, lalu muat ulang halaman.", "yt.do": "Login ke YouTube, lalu kembali ke tab ini. Lagunya dicoba lagi otomatis.",
    "yt.login": "Login YouTube", "yt.notYet": "Belum login? Login YouTube", retry: "Coba lagi", skip: "Lewati",
    "tab.label": "Bagian room", "tab.music": "Musik", "tab.radio": "Radio 24/7", "tab.chat": "Chat",
    "radio.hint": "Bosan dengan playlist? Pilih siaran, audio saja. Antreanmu tetap tersimpan.", "radio.on": "Menyala. Klik untuk mematikan", "radio.auto": "Nyalakan lofi otomatis saat antrean habis",
    "voice.title": "Mendengarkan · {n}", "voice.you": "kamu", "voice.idle": "belum gabung", "voice.name": "Namamu", "voice.leave": "Berhenti mendengarkan",
    "find.ph": "Artis dan judul lagu, atau link YouTube, Spotify, Audius", "find.phYt": "Judul lagu atau link YouTube", "find.label": "Cari lagu", "find.go": "Cari", "find.busy": "Mencari…",
    "find.src": "Sumber lagu", "find.audio": "Audio saja", "find.allow": "Izinkan YouTube (pemutar kecil di pojok)", "find.pick": 'Pilih pengganti untuk "{title}"', "find.list": "{name} · {n} lagu", "find.count": "{n} hasil",
    "find.none": '"{q}" tidak punya versi audio gratis. Coba tulis artis lalu judulnya.', "find.all": "Tambah semua", "find.yt": "Cari di YouTube", "find.close": "Tutup hasil pencarian", "find.swap": "Ganti", "find.add": "Tambah",
    "q.title": "Antrean · {n} lagu", "q.filter": "Saring antrean", "q.clear": "Kosongkan", "q.seeking": "Mencari versi audio… {n} lagu lagi",
    "q.onlyYt": "{n} lagu hanya ada di YouTube, jadi dilewati.", "q.loginPlay": "Login YouTube untuk memutarnya", "q.playYt": "Putar lewat YouTube", "q.purge": "Hapus dari antrean",
    "q.empty": "Belum ada lagu. Cari di atas, lalu tekan Tambah.", "q.noMatch": 'Tidak ada lagu yang cocok dengan "{q}".',
    "row.bad": "Tidak bisa diputar", "row.wait": "Menunggu radio selesai", "row.na": "Tidak ada versi audio", "row.seek": "Mencari versi audio", "row.play": "Putar", "row.pick": "Pilih manual", "row.toAudio": "Ke audio", "row.pickHint": "Pilih sendiri versi audionya",
    "row.up": "Naikkan {title}", "row.down": "Turunkan {title}", "row.del": "Hapus {title}",
    "bar.shuffle": "Acak antrean", "bar.prev": "Lagu sebelumnya", "bar.next": "Lagu berikutnya", "bar.nextSt": "Stasiun berikutnya", "bar.vote": "Voting untuk melewati", "bar.pause": "Jeda", "bar.play": "Putar", "bar.pos": "Posisi lagu", "bar.vol": "Volume di perangkatmu", "bar.mute": "Bisukan", "bar.unmute": "Bunyikan",
    "loop.off": "Loop mati", "loop.track": "Ulangi lagu", "loop.queue": "Ulangi antrean",
    "chat.title": "Chat dan perintah", "chat.a": "Ketik", "chat.b": "judul lagu, atau", "chat.c": "untuk radio 24/7. Pesan biasa terkirim sebagai chat.", "chat.only": "Hanya kamu yang melihat ini", "chat.ph": "Tulis pesan atau /perintah", "chat.label": "Tulis pesan atau perintah", "chat.opts": "Pilihan perintah",
    "arg.q": "judul atau link", "arg.st": "nama stasiun", "arg.n": "nomor", "arg.move": "dari ke",
    "cmd.play": "Cari lagu lalu masukkan ke antrean", "cmd.yt": "Cari di YouTube (video tampil, bisa minta login)", "cmd.skip": "Lewati lagu ini (voting jika room dikunci)", "cmd.pause": "Jeda untuk semua orang", "cmd.resume": "Lanjutkan musik", "cmd.lofi": "Nyalakan radio 24/7", "cmd.playlist": "Matikan radio, kembali ke antrean",
    "cmd.queue": "Lihat antrean", "cmd.np": "Lagu yang sedang diputar", "cmd.loop": "Ulangi lagu atau antrean", "cmd.shuffle": "Acak antrean", "cmd.seek": "Lompat ke waktu tertentu", "cmd.jump": "Putar lagu nomor tertentu", "cmd.remove": "Hapus lagu dari antrean", "cmd.move": "Pindahkan urutan lagu", "cmd.clear": "Kosongkan antrean, lagu ini tetap jalan",
    "cmd.stop": "Hentikan musik dan hapus semua antrean", "cmd.volume": "Volume di perangkatmu saja", "cmd.join": "Mulai mendengarkan", "cmd.leave": "Berhenti mendengarkan", "cmd.help": "Daftar semua perintah",
    "say.ytOff": 'YouTube dimatikan supaya tidak ada video dan login. Pakai /play, atau centang "Izinkan YouTube" di bawah kotak pencarian.', "say.playEx": "Tulis judulnya, contoh: /play dewa 19 kangen", "say.noAudio": '"{q}" tidak punya versi audio gratis. Coba tulis artis lalu judulnya.', "say.noAudioYt": '"{q}" tidak punya versi audio gratis. Coba tulis artis lalu judulnya, atau /yt {q}',
    "say.nothing": "Tidak ada lagu yang sedang diputar.", "say.seekEx": "Contoh: /seek 1:30", "say.noSeek": "Siaran live tidak bisa digeser.", "say.stations": "Stasiun: {list}", "say.radioOff": "Radio sedang mati.", "say.qEmpty": "Antrean kosong.", "say.now": "sekarang", "say.more": "…dan {n} lagu lagi",
    "say.live": "Siaran live", "say.by": "diminta {by}", "say.noNum": "Nomor lagu tidak ada di antrean.", "say.moveEx": "Contoh: /move 5 2", "say.vol": "Volume kamu: {n}%", "say.volEx": "Contoh: /volume 50", "say.unknown": 'Perintah "{c}" tidak ada. Ketik /help untuk daftarnya.',
    "l.reconnect": "Menyambung ulang radio {station}.", "l.stFail": "Siaran {from} tidak bisa diputar. Pindah ke {station}.", "l.stGiveUp": "Radio dimatikan karena 3 siaran beruntun gagal. Cek koneksi internet, lalu nyalakan lagi.",
    "l.endRadio": "Antrean habis. Lanjut ke radio {station}.", "l.end": "Antrean habis. Tambah lagu lagi atau nyalakan radio lofi.",
    "l.add": '{by} menambahkan "{title}" (nomor {n}).', "l.addMany": "{by} menambahkan {n} lagu ke antrean.", "l.swap": '{by} mengganti "{from}" dengan "{title}".', "l.fail3": "3 lagu beruntun gagal, jadi musik dijeda. Cek koneksi internet, lalu lanjutkan.", "l.bad": '"{title}" tidak bisa diputar, dilewati.',
    "l.vote": "{by} ingin melewati lagu ini ({n}/{need} suara).", "l.toStation": "Radio pindah ke {station}.", "l.skip": '{by} melewati "{title}".', "l.voted": 'Hasil voting: "{title}" dilewati.', "l.pause": "{by} menjeda musik.", "l.resume": "{by} melanjutkan musik.",
    "l.loop.off": "Loop dimatikan.", "l.loop.track": "Mengulang lagu ini.", "l.loop.queue": "Mengulang seluruh antrean.", "l.shuffle": "{by} mengacak antrean.", "l.remove": '{by} menghapus "{title}".', "l.clear": "{by} mengosongkan antrean.", "l.stop": "{by} menghentikan musik dan mengosongkan antrean.",
    "l.radio": "{by} menyalakan radio {station}. Antrean disimpan dan bisa dilanjutkan.", "l.radioOff": "Radio dimatikan.", "l.radioBack": 'Radio dimatikan. Kembali ke "{title}" di {at}.', "l.audioOnly": "Mode audio saja: tanpa video dan tanpa login.", "l.ytOn": "YouTube diizinkan. Pemutarnya tampil kecil di pojok, dan YouTube bisa meminta login.",
    "l.purge": "{by} menghapus {n} lagu yang tidak punya versi audio.", "l.autoOn": "Kalau antrean habis, radio lofi menyala otomatis.", "l.autoOff": "Radio otomatis dimatikan.", "l.onlyYt": '"{title}" hanya ada di YouTube, jadi dilewati.',
    "l.done": "Selesai mencari versi audio: {ok} lagu siap diputar, {na} tidak tersedia dan akan dilewati.", "l.lock": "{by} mengunci room. Hanya DJ yang mengatur musik; yang lain bisa voting skip.", "l.unlock": "{by} membuka kunci room.",
    locked: "Room dikunci. Hanya DJ yang bisa melakukan ini.", "e.server": "Terjadi kesalahan di server. Coba lagi.", "e.net": "Tidak bisa menghubungi server. Cek koneksimu.", "e.find": "Pencarian gagal. Cek koneksimu.", "e.create": "Gagal membuat room. Coba lagi.", "e.noRoom": "Room tidak ditemukan. Cek lagi kodenya.", "e.id": "ID tidak valid.",
    "e.audius": "Audius sedang bermasalah ({n}). Coba lagi sebentar.", "e.audiusLink": "Link Audius tidak ditemukan.", "e.audiusPlay": "Link itu bukan lagu yang bisa diputar.", "e.full": "Antrean penuh (maksimal {n} lagu).", "e.song": "Lagu tidak valid.", "e.noAudio": "Lagu ini tidak punya versi audio gratis.", "e.loop": "Pilihan loop: off, track, atau queue.", "e.station": "Stasiun radio itu tidak tersedia. Coba stasiun lain.", "e.action": "Aksi tidak dikenal.",
    "e.vercel": "Vercel tidak bisa menyimpan data di memori. Hubungkan Redis gratis, atau jalankan di komputer sendiri (lihat README).", "e.busy": "Room sedang sibuk. Coba lagi.", "e.ytRefuse": "YouTube menolak permintaan ({n}). Coba lagi, atau tempel link videonya.", "e.ytSearch": "YouTube sedang menolak pencarian. Coba lagi nanti, atau tempel link videonya.", "e.ytNone": "Tidak ada hasil. Coba kata kunci lain, atau tempel link videonya.", "e.ytList": "Playlist kosong, privat, atau tidak ditemukan.", "e.ytEmbed": "Pemilik video ini tidak mengizinkan pemutaran di luar YouTube.", "e.ytGone": "Video tidak ditemukan atau privat.",
    "e.spotifyOne": "Dari Spotify, hanya link satu lagu yang didukung (bukan album atau playlist).", "e.spotify": "Link Spotify tidak valid.", "e.many": "Terlalu banyak percobaan. Coba lagi 5 menit lagi.", "e.pin": "PIN DJ salah. PIN ada di layar pembuat room, lewat tombol Lihat PIN DJ.", "e.notDJ": "Kamu bukan DJ di room ini.", "e.player": "Pemutar YouTube gagal dimuat. Cek koneksi atau pemblokir iklan.", "e.playerCode": "Pemutar YouTube bermasalah (kode {n}). Coba muat ulang halaman.",
    "note.spotify": 'Dari Spotify: "{title}". Pilih versinya.',
    "st.lofi": "Lofi Beats", "std.lofi": "Beat santai untuk belajar dan kerja", "st.chillhop": "Chillhop", "std.chillhop": "Chillhop instrumental", "st.hunter": "Lofi Hunter", "std.hunter": "Lofi campuran dari Brasil", "st.hotmix": "Lofi Hotmix", "std.hotmix": "Lofi hip hop", "st.klasik": "Lofi klasik", "std.klasik": "Lofi hip hop instrumental",
    "st.jazzhop": "Jazzhop", "std.jazzhop": "Beat jazz dan nu-jazz", "st.jazz": "Kafe jazz", "std.jazz": "Smooth jazz dan lounge", "st.tidur": "Suara alam", "std.tidur": "Untuk tidur dan istirahat", "st.vapor": "Vaporwave", "std.vapor": "Retro dan city pop",
  },
};

/** Parameter st dan fromSt berisi ID stasiun, lalu diterjemahkan menjadi {station} dan {from}. */
export function translate(lang, key, p = {}) {
  const dict = MSG[lang] || MSG[DEFAULT_LANG], v = dict[key] ?? MSG[DEFAULT_LANG][key];
  if (v === undefined) return key; // pesan lama atau teks bebas: tampilkan apa adanya
  const q = { ...p };
  if (p.st) q.station = translate(lang, `st.${p.st}`);
  if (p.fromSt) q.from = translate(lang, `st.${p.fromSt}`);
  return typeof v === "function" ? v(q) : v.replace(/\{(\w+)\}/g, (m, k) => (k in q ? String(q[k]) : m));
}
/** Kesalahan yang bisa diterjemahkan di layar penerimanya. */
export const fail = (key, p) => Object.assign(new Error(key), { key, p });
