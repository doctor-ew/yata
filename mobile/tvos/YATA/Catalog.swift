import Foundation
import CryptoKit
import Combine

struct Catalog: Decodable {
    let version: Int
    let shows: [Show]
    let channelRegistry: ChannelRegistry
}

struct Show: Decodable, Identifiable {
    var isKrofft: Bool { id == "land-lost" || id.hasPrefix("krofft-") }
    let id: String
    let title: String
    let channel: String
    let episodes: [Episode]
}

struct Episode: Decodable, Identifiable {
    let id: String
    let title: String
    let sources: [Source]
    var kind: String? = nil

    var youtubeURL: URL? {
        guard kind == "episode" else { return nil }
        return sources.lazy.compactMap(\.youtubeURL).first
    }

    var playableURL: URL? { sources.compactMap(\.playableURL).first }
}

struct Source: Decodable {
    let provider: String
    let url: String
    let availability: String

    // Rebuild a canonical watch URL. A catalog entry cannot supply a custom
    // app scheme, redirect parameter or arbitrary QR payload.
    var youtubeURL: URL? {
        let prefix = "https://www.youtube.com/watch?v="
        guard provider == "youtube", ["verified", "unverified"].contains(availability),
              url.hasPrefix(prefix) else { return nil }
        let id = url.dropFirst(prefix.count)
        let allowed = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-"
        guard id.utf8.count == 11, id.allSatisfy({ allowed.contains($0) }) else { return nil }
        return URL(string: prefix + id)
    }

    var playableURL: URL? {
        guard provider == "archive", availability == "verified",
              let value = URL(string: url), value.scheme == "https",
              value.host == "archive.org", value.user == nil, value.password == nil,
              value.port == nil || value.port == 443,
              value.path.hasPrefix("/download/"),
              ["mp4", "m4v", "mov", "m3u8"].contains(value.pathExtension.lowercased()) else { return nil }
        return value
    }
}

struct ChannelRegistry: Decodable {
    let version: Int
    let channels: [TVChannel]

    func valid(for ids: [String]) -> Bool {
        let defaults = Dictionary(uniqueKeysWithValues: TVChannel.all.map { ($0.id, $0.number) })
        let reserved = ["all", "none", "library", "movies", "custom", "arcade", "constructor", "prototype"]
        guard version == 1, channels.map(\.id) == ids, ids.first == "mixed",
              Set(ids).isSuperset(of: defaults.keys), Set(ids).count == ids.count,
              Set(channels.map(\.number)).count == ids.count else { return false }
        return channels.allSatisfy { channel in
            guard channel.id.range(of: "^[a-z][a-z0-9-]{0,31}$", options: .regularExpression) != nil,
                  !reserved.contains(channel.id),
                  channel.number.range(of: "^[0-9]{2}$", options: .regularExpression) != nil,
                  !["00","03"].contains(channel.number),
                  !channel.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  channel.name.utf16.count <= 80,
                  channel.name.rangeOfCharacter(from: .controlCharacters.union(CharacterSet(charactersIn: "<>"))) == nil,
                  let fallback = channel.fallback, defaults[fallback] != nil else { return false }
            if let number = defaults[channel.id] { return channel.number == number && fallback == channel.id }
            return fallback != "mixed"
        }
    }
}

struct CatalogManifest: Decodable {
    let version: Int
    let requires: [String]
    let channelIds: [String]
    let revision: String
    let catalog: String

    var valid: Bool {
        version == 2 && requires == ["channel-registry-v1"] && (9...32).contains(channelIds.count)
            && revision.count == 64 && revision.allSatisfy { "0123456789abcdef".contains($0) }
            && catalog == "data/catalogs/\(revision).json"
    }
}

enum CatalogError: LocalizedError {
    case invalid
    var errorDescription: String? { "The catalog could not be verified. Please try again." }
}

enum CatalogReader {
    static let base = URL(string: "https://doctorew.com/tv/")!

    static func decode(_ data: Data, manifest: CatalogManifest) throws -> Catalog {
        guard manifest.valid, data.count <= 8_000_000,
              SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() == manifest.revision else {
            throw CatalogError.invalid
        }
        let catalog = try JSONDecoder().decode(Catalog.self, from: data)
        let ids = Set(manifest.channelIds)
        guard catalog.channelRegistry.valid(for: manifest.channelIds),
              catalog.shows.allSatisfy({ ids.contains($0.channel) && $0.channel != "mixed" }),
              catalog.version == 1, !catalog.shows.isEmpty, catalog.shows.count <= 512,
              Set(catalog.shows.map(\.id)).count == catalog.shows.count else { throw CatalogError.invalid }
        return catalog
    }

    static func read(_ url: URL, limit: Int) async throws -> Data {
        var request = URLRequest(url: url)
        request.timeoutInterval = 20
        let (bytes, response) = try await URLSession.shared.bytes(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200,
              http.url?.scheme == "https", http.url?.host == url.host,
              response.expectedContentLength <= limit else { throw CatalogError.invalid }
        var data = Data()
        for try await byte in bytes {
            guard data.count < limit else { throw CatalogError.invalid }
            data.append(byte)
        }
        return data
    }

    static func remote() async throws -> Catalog {
        let data = try await read(base.appendingPathComponent("data/published-catalog-v3-manifest.json"), limit: 64_000)
        let manifest = try JSONDecoder().decode(CatalogManifest.self, from: data)
        guard manifest.valid else { throw CatalogError.invalid }
        return try decode(await read(base.appendingPathComponent(manifest.catalog), limit: 8_000_000), manifest: manifest)
    }

    static func bundled() throws -> Catalog {
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Catalog"),
              let manifestData = try? Data(contentsOf: root.appendingPathComponent("manifest.json")) else {
            throw CatalogError.invalid
        }
        let manifest = try JSONDecoder().decode(CatalogManifest.self, from: manifestData)
        return try decode(Data(contentsOf: root.appendingPathComponent("catalog.json")), manifest: manifest)
    }
}

@MainActor
final class CatalogStore: ObservableObject {
    @Published private var current: Catalog?
    var shows: [Show] { current?.shows ?? [] }
    var channels: [TVChannel] {
        let stations = current?.channelRegistry.channels.sorted { $0.number < $1.number } ?? TVChannel.all
        return TVChannel.withKrofft(stations, shows: shows)
    }
    @Published var status = "Loading your television library…"

    func load() async {
        if shows.isEmpty, let catalog = try? CatalogReader.bundled() {
            current = catalog
            status = "Bundled catalog"
        }
        do {
            current = try await CatalogReader.remote()
            status = "Catalog up to date"
        } catch {
            status = shows.isEmpty ? error.localizedDescription : "Using bundled catalog. Refresh unavailable."
        }
    }
}

// Native channel rotation uses verified playable episodes, one show per turn.
// Shared wall-clock scheduling and the Channel 00 queue remain separate work.
struct StartupAttempts {
    private(set) var failures = 0

    mutating func canSkip(playlistCount: Int) -> Bool {
        failures += 1
        return failures < min(3, playlistCount)
    }
}

struct TVChannel: Identifiable, Decodable {
    let id: String
    let number: String
    let name: String
    var fallback: String? = nil

    static let all = [
        TVChannel(id: "mixed", number: "01", name: "YATA Channels"),
        TVChannel(id: "action", number: "02", name: "Action Adventure"),
        TVChannel(id: "cartoons", number: "04", name: "Saturday Morning"),
        TVChannel(id: "comedy", number: "05", name: "Comedy"),
        TVChannel(id: "seventies", number: "06", name: "70s Prime Time"),
        TVChannel(id: "late-night", number: "07", name: "Late Night Toons"),
        TVChannel(id: "nick", number: "08", name: "Nickelodeon"),
        TVChannel(id: "drama", number: "09", name: "Drama"),
        TVChannel(id: "scifi", number: "10", name: "Sci-Fi")
    ]

    // A local preset keeps the shared catalog registry and station numbers intact.
    static let krofft = TVChannel(id: "preset:krofft", number: "K", name: "Sid and Marty Krofft")
    static func withKrofft(_ channels: [TVChannel], shows: [Show]) -> [TVChannel] {
        guard shows.contains(where: { $0.id.hasPrefix("krofft-") && $0.episodes.contains { $0.playableURL != nil } }),
              !channels.contains(where: { $0.id == krofft.id }) else { return channels }
        return channels + [krofft]
    }

    static func startup(last: String, shows: [Show], channels: [TVChannel] = all) -> String {
        !playlist(last, shows: shows, channels: channels).isEmpty ? last : "mixed"
    }

    static func playlist(_ channel: String, shows: [Show], channels: [TVChannel] = all) -> [Episode] {
        guard channels.contains(where: { $0.id == channel }) else { return [] }
        let queues = shows.filter {
            if channel == krofft.id { return $0.isKrofft }
            return (channel == "mixed" || $0.channel == channel) && $0.id != "vintage-commercials"
        }.map { $0.episodes.filter { $0.kind == "episode" && $0.playableURL != nil } }
        var result: [Episode] = []
        for index in 0..<(queues.map(\.count).max() ?? 0) {
            for queue in queues where index < queue.count { result.append(queue[index]) }
        }
        return result
    }
}
