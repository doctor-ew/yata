import SwiftUI
import AVKit
import CoreImage
import CoreImage.CIFilterBuiltins

@main
struct YATAApp: App {
    var body: some Scene { WindowGroup { LibraryView() } }
}

struct LibraryView: View {
    @StateObject private var catalog = CatalogStore()
    @State private var query = ""
    @State private var tab = "watch"

    var filteredShows: [Show] {
        catalog.shows.filter {
            query.isEmpty || $0.title.localizedCaseInsensitiveContains(query) ||
            ($0.isKrofft && "Sid and Marty Krofft".localizedCaseInsensitiveContains(query))
        }
            .sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }
    }

    var body: some View {
        TabView(selection: $tab) {
            WatchView(catalog: catalog, active: tab == "watch")
                .tabItem { Label("Watch", systemImage: "play.tv") }.tag("watch")
            NavigationStack {
                List {
                    Section {
                        ForEach(filteredShows) { show in
                            NavigationLink(value: show.id) {
                                VStack(alignment: .leading) {
                                    Text(show.title).font(.headline)
                                    Text("\(show.episodes.count) episodes · \(show.channel.capitalized)")
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }
                    } header: { Text(catalog.status) }
                    Button("Refresh catalog") { Task { await catalog.load() } }
                }
                .searchable(text: $query, prompt: "Find a show")
                .navigationTitle("YATA")
                .navigationDestination(for: String.self) { id in
                    if let show = catalog.shows.first(where: { $0.id == id }) { EpisodesView(show: show) }
                }
            }
            .tabItem { Label("Library", systemImage: "tv") }.tag("library")
            AboutView().tabItem { Label("About", systemImage: "info.circle") }.tag("about")
        }
        .tint(.orange)
        .task { await catalog.load() }
    }
}

struct WatchView: View {
    @ObservedObject var catalog: CatalogStore
    let active: Bool
    @AppStorage("yata.tv.lastChannel") private var lastChannel = "mixed"
    @State private var selected = "mixed"
    @State private var playlist: [Episode] = []
    @State private var index = 0
    @State private var player = AVPlayer()
    @State private var started = false
    @State private var playbackError = false
    @State private var attempts = StartupAttempts()
    @State private var currentItem: AVPlayerItem?

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Text("YATA").font(.headline)
                Picker("Channel", selection: $selected) {
                    ForEach(catalog.channels) { channel in
                        Text(channel.id == TVChannel.krofft.id ? "Krofft" : channel.number).tag(channel.id).accessibilityLabel(channel.name)
                    }
                }.onChange(of: selected) { _, _ in tune() }
            }
            if playlist.isEmpty {
                ContentUnavailableView("Waiting for a playable channel", systemImage: "tv", description: Text(catalog.status))
            } else {
                VideoPlayer(player: player)
                Text([catalog.channels.first { $0.id == selected }?.name, playlist[index].title]
                    .compactMap { $0 }.joined(separator: " · ")).font(.caption)
                HStack {
                    Button("Previous channel") { changeChannel(-1) }
                    Button("Next program") { advance() }
                    Button("Next channel") { changeChannel(1) }
                }
                if playbackError {
                    Text("This stream could not play. Try the next program.").foregroundStyle(.orange)
                }
            }
        }
        .padding(32)
        .onChange(of: catalog.shows.map(\.id)) { _, _ in startIfReady() }
        .onAppear { startIfReady(); if active { player.play() } }
        .onChange(of: active) { _, value in
            if value { startIfReady(); player.play() } else { player.pause() }
        }
        .onDisappear { player.pause() }
        .task(id: active ? currentItem : nil) {
            // AVPlayer can fail before playback starts, without a failed-to-end notification.
            guard active, let item = currentItem else { return }
            for _ in 0..<80 {
                guard !Task.isCancelled, active, player.currentItem === item else { return }
                if item.status == .failed { break }
                if item.currentTime().seconds > 0 || player.timeControlStatus == .playing { return }
                do { try await Task.sleep(for: .milliseconds(250)) } catch { return }
            }
            guard !Task.isCancelled, active, player.currentItem === item else { return }
            if item.status != .failed && player.timeControlStatus == .paused { return }
            skipFailedItem()
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)) { notice in
            guard active, let item = notice.object as? AVPlayerItem, item === player.currentItem else { return }
            advance()
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemFailedToPlayToEndTime)) { notice in
            guard active, let item = notice.object as? AVPlayerItem, item === player.currentItem else { return }
            skipFailedItem()
        }
    }

    private func skipFailedItem() {
        if attempts.canSkip(playlistCount: playlist.count) {
            index = (index + 1) % playlist.count
            playCurrent()
        } else {
            player.pause()
            playbackError = true
        }
    }

    private func startIfReady() {
        guard !started, !catalog.shows.isEmpty else { return }
        selected = TVChannel.startup(last: lastChannel, shows: catalog.shows, channels: catalog.channels)
        started = true
        tune()
    }

    private func tune() {
        playlist = TVChannel.playlist(selected, shows: catalog.shows, channels: catalog.channels)
        index = 0
        attempts = StartupAttempts()
        guard !playlist.isEmpty else { currentItem = nil; player.replaceCurrentItem(with: nil); return }
        lastChannel = selected
        playCurrent()
    }

    private func playCurrent() {
        guard playlist.indices.contains(index), let url = playlist[index].playableURL else { return }
        playbackError = false
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
        try? AVAudioSession.sharedInstance().setActive(true)
        let item = AVPlayerItem(url: url)
        currentItem = item
        player.replaceCurrentItem(with: item)
        if active { player.play() }
    }

    private func advance() {
        guard !playlist.isEmpty else { return }
        attempts = StartupAttempts()
        index = (index + 1) % playlist.count
        playCurrent()
    }

    private func changeChannel(_ delta: Int) {
        let available = catalog.channels.filter { !TVChannel.playlist($0.id, shows: catalog.shows, channels: catalog.channels).isEmpty }
        guard !available.isEmpty else { return }
        let current = available.firstIndex { $0.id == selected } ?? 0
        selected = available[(current + delta + available.count) % available.count].id
    }
}

struct EpisodesView: View {
    let show: Show
    @State private var selected: Episode?

    var body: some View {
        List(show.episodes) { episode in
            Button { selected = episode } label: {
                VStack(alignment: .leading) {
                    Text(episode.title)
                    if episode.playableURL == nil, episode.youtubeURL != nil {
                        Label("Open in YouTube", systemImage: "arrow.up.right.square")
                            .font(.caption)
                    } else if episode.playableURL == nil {
                        Text("This provider is not available in the Apple TV player.")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
            }
            .disabled(episode.playableURL == nil && episode.youtubeURL == nil)
        }
        .navigationTitle(show.title)
        .fullScreenCover(item: $selected) { episode in
            if let url = episode.playableURL {
                PlayerView(url: url)
            } else if let url = episode.youtubeURL {
                YouTubeHandoff(show: show.title, episode: episode.title, url: url)
            }
        }
    }
}

struct YouTubeHandoff: View {
    let show: String
    let episode: String
    let url: URL
    @Environment(\.dismiss) private var dismiss
    @State private var failed = false

    private func openVideo() {
        UIApplication.shared.open(url, options: [.universalLinksOnly: true]) { success in
            failed = !success
        }
    }

    private var code: CGImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(url.absoluteString.utf8)
        filter.correctionLevel = "M"
        guard let output = filter.outputImage else { return nil }
        let scaled = output.transformed(by: CGAffineTransform(scaleX: 12, y: 12))
        return CIContext().createCGImage(scaled, from: scaled.extent)
    }

    var body: some View {
        ZStack {
            Color(red: 0.05, green: 0.10, blue: 0.14).ignoresSafeArea()
            HStack(spacing: 100) {
                VStack(alignment: .leading, spacing: 30) {
                    Text(show).font(.headline).foregroundStyle(.orange)
                    Text(episode).font(.title).bold().foregroundStyle(.white).lineLimit(4).minimumScaleFactor(0.65)
                    Text(failed
                         ? "Apple TV couldn’t open YouTube. Scan the code with your phone to watch."
                         : "Open the YouTube app or scan the code with your phone. You may need to sign in.")
                        .font(.body).foregroundStyle(.white.opacity(0.85))
                        .fixedSize(horizontal: false, vertical: true)
                    HStack(spacing: 36) {
                        Button(failed ? "Try again" : "Open in YouTube", action: openVideo)
                        Button("Back") { dismiss() }
                    }.padding(.top, 28)
                }.frame(width: 900, alignment: .leading)
                VStack(spacing: 24) {
                    if let image = code {
                        Image(decorative: image, scale: 1)
                            .interpolation(.none).resizable().scaledToFit().frame(width: 400, height: 400)
                            .padding(64).background(.white, in: RoundedRectangle(cornerRadius: 24))
                            .accessibilityLabel("Scan to watch on YouTube")
                    }
                    Text("youtu.be/" + String(url.absoluteString.suffix(11)))
                        .font(.system(size: 31, design: .monospaced)).foregroundStyle(.white)
                }
            }
        }
    }
}

struct PlayerView: View {
    @State private var player: AVPlayer

    init(url: URL) { _player = State(initialValue: AVPlayer(url: url)) }

    var body: some View {
        VideoPlayer(player: player)
            .ignoresSafeArea()
            .onAppear {
                try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
                try? AVAudioSession.sharedInstance().setActive(true)
                player.play()
            }
            .onDisappear {
                player.pause()
                try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            }
    }
}

struct AboutView: View {
    var body: some View {
        NavigationStack {
            List {
                Text("YATA — It’s probably a rerun.").font(.title)
                Text("Created by Drew Schillinger")
                Text("Video belongs to its respective creators and rights holders. Internet Archive supplies streams. YouTube links open separately. Availability varies.")
                Text("Source, attribution and release notes are available at the addresses below.")
                Text("https://github.com/doctor-ew/yata")
                Text("https://github.com/doctor-ew/yata/blob/main/ATTRIBUTION.md")
                Text("https://github.com/doctor-ew/yata/blob/main/CHANGELOG.md")
                NavigationLink("Licenses and attribution") {
                    ScrollView {
                        Text(notices).font(.caption).padding(60)
                    }
                }
            }.navigationTitle("About YATA")
        }
    }

    private var notices: String {
        ["LICENSE", "ATTRIBUTION.md"].compactMap { name in
            guard let url = Bundle.main.resourceURL?.appendingPathComponent("Notices/\(name)") else { return nil }
            return try? String(contentsOf: url, encoding: .utf8)
        }.joined(separator: "\n\n")
    }
}
