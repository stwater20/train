# From the repository root run: workerd test tools/test_rail_world.capnp
# Load the same Worker and rail network without binding any HTTP ports.
using Workerd = import "/workerd/workerd.capnp";
const test :Workerd.Config = (
  services = [
    (name = "rail-play", worker = (
      modules = [
        (name = "tools/rail_socket_fixture.mjs", esModule = embed "rail_socket_fixture.mjs"),
        (name = "workers/rail-play/worker.js", esModule = embed "../workers/rail-play/worker.js"),
        (name = "live/play/network.mjs", esModule = embed "../live/play/network.mjs"),
        (name = "live/play/interactions.mjs", esModule = embed "../live/play/interactions.mjs"),
        (name = "live/play/walk.mjs", esModule = embed "../live/play/walk.mjs"),
        (name = "live/play/shift.mjs", esModule = embed "../live/play/shift.mjs"),
        (name = "live/play/party.mjs", esModule = embed "../live/play/party.mjs"),
        (name = "live/play/crowd.mjs", esModule = embed "../live/play/crowd.mjs"),
        (name = "live/play/layout.mjs", esModule = embed "../live/play/layout.mjs"),
        (name = "live/play/blueprint.mjs", esModule = embed "../live/play/blueprint.mjs"),
        (name = "live/play/world.mjs", esModule = embed "../live/play/world.mjs"),
        (name = "live/net.json", json = embed "../live/net.json")
      ],
      compatibilityDate = "2026-04-01",
      bindings = [(name = "WORLD", durableObjectNamespace = (className = "RailWorld"))],
      durableObjectNamespaces = [(className = "RailWorld", uniqueKey = "rail-play-test", enableSql = true)],
      durableObjectStorage = (inMemory = void)
    ))
  ],
  sockets = []
);
