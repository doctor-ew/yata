import Foundation
import CryptoKit

@main
struct CatalogTests {
    static func main() throws {
        var attempts = StartupAttempts()
        precondition(attempts.canSkip(playlistCount: 100))
        precondition(attempts.canSkip(playlistCount: 100))
        precondition(!attempts.canSkip(playlistCount: 100))
        attempts = StartupAttempts()
        precondition(!attempts.canSkip(playlistCount: 1))
        print("PASS: bounded startup failures and no single-program loop")
        let root = URL(fileURLWithPath: CommandLine.arguments[1])
        let manifest = try JSONDecoder().decode(CatalogManifest.self, from: Data(contentsOf: root.appendingPathComponent("manifest.json")))
        let data = try Data(contentsOf: root.appendingPathComponent("catalog.json"))
        let catalog = try CatalogReader.decode(data, manifest: manifest)
        let channels = catalog.channelRegistry.channels
        let stations = TVChannel.withKrofft(channels, shows: catalog.shows)
        let krofft = TVChannel.playlist(TVChannel.krofft.id, shows: catalog.shows, channels: stations)
        let expected = catalog.shows.filter(\.isKrofft).flatMap(\.episodes).filter { $0.kind == "episode" && $0.playableURL != nil }
        if catalog.shows.contains(where: { $0.id.hasPrefix("krofft-") }) {
            precondition(!krofft.isEmpty && Set(krofft.map(\.id)) == Set(expected.map(\.id)))
            precondition(krofft.count == expected.count)
            print("PASS: Krofft preset contains \(krofft.count) native episodes")
        }
        precondition(TVChannel.withKrofft(channels, shows: []).count == channels.count)
        precondition(channels.contains { $0.id == "game-shows" && $0.number == "11" })
        precondition(!TVChannel.playlist("game-shows", shows: catalog.shows, channels: channels).isEmpty)
        precondition(!catalog.channelRegistry.valid(for: Array(manifest.channelIds.reversed())))
        precondition(!CatalogManifest(version: 2, requires: ["future"], channelIds: manifest.channelIds,
            revision: manifest.revision, catalog: manifest.catalog).valid)
        print("PASS: channel registry, Game Shows playlist, unsupported capabilities and channel mismatch")
        precondition(!catalog.shows.isEmpty)
        precondition(catalog.shows.flatMap(\.episodes).contains { $0.playableURL != nil })
        do {
            _ = try CatalogReader.decode(data + Data([32]), manifest: manifest)
            fatalError("Tampered snapshot accepted")
        } catch CatalogError.invalid {}
        do {
            _ = try CatalogReader.decode(data, manifest: CatalogManifest(version: manifest.version, requires: manifest.requires, channelIds: manifest.channelIds, revision: manifest.revision, catalog: "https://evil.example/catalog.json"))
            fatalError("Foreign manifest path accepted")
        } catch CatalogError.invalid {}
        for url in ["http://archive.org/download/test/file.mp4", "https://evil.example/download/test/file.mp4", "https://archive.org.evil.example/download/test/file.mp4", "https://user@archive.org/download/test/file.mp4", "https://archive.org:444/download/test/file.mp4", "https://archive.org/details/test", "https://archive.org/download/test/file.html"] {
            precondition(Source(provider: "archive", url: url, availability: "verified").playableURL == nil, "Unsafe source accepted")
        }
        let valid = "https://archive.org/download/test/file.mp4"
        precondition(Source(provider: "archive", url: valid, availability: "verified").playableURL != nil)
        precondition(Source(provider: "archive", url: valid, availability: "unavailable").playableURL == nil)
        precondition(Source(provider: "youtube", url: valid, availability: "verified").playableURL == nil)
        let watch = "https://www.youtube.com/watch?v=flXLK8Vb31M"
        let link = Source(provider: "youtube", url: watch, availability: "unverified")
        let manual = Episode(id: "manual", title: "Manual", sources: [link], kind: "episode")
        precondition(manual.youtubeURL?.absoluteString == watch && manual.playableURL == nil)
        precondition(Source(provider: "archive", url: watch, availability: "verified").youtubeURL == nil)
        precondition(Source(provider: "youtube", url: watch, availability: "unavailable").youtubeURL == nil)
        for invalid in [watch + "&next=evil", watch + "#", String(watch.dropLast()), watch + "x",
                        "https://www.youtube.com.evil.example/watch?v=flXLK8Vb31M",
                        "youtube://watch?v=flXLK8Vb31M", "https://www.youtube.com/watch?v=flXLK8Vb31/"] {
            precondition(Source(provider: "youtube", url: invalid, availability: "verified").youtubeURL == nil)
        }
        let links = catalog.shows.flatMap(\.episodes).filter { $0.youtubeURL != nil && $0.playableURL == nil }
        print("PASS: manual YouTube URLs, rejection checks and Archive separation. Link-only episodes:", links.count)
        let source = Source(provider: "archive", url: valid, availability: "verified")
        let a = Episode(id: "a", title: "A", sources: [source], kind: "episode")
        let b = Episode(id: "b", title: "B", sources: [source], kind: "episode")
        let c = Episode(id: "c", title: "C", sources: [source], kind: "episode")
        let bumper = Episode(id: "bumper", title: "Break", sources: [source], kind: "bumper")
        let blocked = Episode(id: "blocked", title: "Unavailable", sources: [], kind: "episode")
        let shows = [Show(id: "one", title: "One", channel: "action", episodes: [a, b, bumper, blocked]),
                     Show(id: "two", title: "Two", channel: "comedy", episodes: [c])]
        precondition(TVChannel.startup(last: "comedy", shows: shows) == "comedy")
        precondition(TVChannel.startup(last: "custom", shows: shows) == "mixed")
        precondition(TVChannel.startup(last: "scifi", shows: shows) == "mixed")
        precondition(TVChannel.playlist("mixed", shows: shows).map(\.id) == ["a", "c", "b"])
        precondition(TVChannel.playlist("action", shows: shows).map(\.id) == ["a", "b"])
        precondition(TVChannel.playlist("unknown", shows: shows).isEmpty)
        precondition(TVChannel.playlist("mixed", shows: []).isEmpty)
        precondition(!TVChannel.playlist("mixed", shows: catalog.shows).isEmpty)
        print("PASS: saved channel, missing/empty channel fallback, mixed rotation, provider filtering and empty catalog")
        print("PASS: published snapshot decoding, tamper rejection, manifest path, provider and playback URL boundaries")
    }
}
