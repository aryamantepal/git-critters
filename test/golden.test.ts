// Someone's committed GIF should only change when they ask for a different critter.
// These are the SHA-256 hashes of each colourway's GIF with the default traits,
// taken before traits existed (the dragon's and frog's after redesign), so the art has to
// stay byte for byte the same.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { critters } from "../src/critters/index.ts";
import { encodeGif } from "../src/engine/gif.ts";
import { DEFAULT_TRAITS } from "../src/engine/traits.ts";

const HASHES: Record<string, string> = {
  "dragon/ember": "3374d22046e22b41b78b6511c32c23078e1f05553acdcbf9db5636086c6f0d6a",
  "dragon/frost": "221d01a57ea1dcceb70ec3248679743bba7763594efa1b59989938245c8a9a8a",
  "dragon/moss": "7cbdad55634c3da3a00abdfbbff5d916f2d8319dc0f5252933327e8162474f28",
  "axolotl/blossom": "c73f7475b44873b9440607cf10a53d7a92c71e2417cf8d589381aa5f40a683c0",
  "axolotl/gold": "47fab38de9438c9f3fa800338fdd650195558a419a9b99e17e412778a6a69369",
  "axolotl/dusk": "69c0ac2b616e530c0bb4705612eb1d3b96ab1646f5c81054c81309559e53e6c1",
  "jellyfish/lagoon": "6f08508757e9fdab32fc95a6e9e04c699ba8955d5ea768b4fc7f07b1004909eb",
  "jellyfish/orchid": "e08a2e5ac2744235c32fd440dcc10ecd14b1e864ede19d452fcdac17cc263fb9",
  "jellyfish/coral": "59e99c6ce63c07ec52d79380618f539e0d12b1dfe4d89afd710f2f18be9a30a6",
  "ghost/moon": "7049a2fe84fae6977748be7934dcc79c0e2d679df30ea5a30eb04e95de577c39",
  "ghost/mint": "4cfa190d4cc56cacbdae96a815850e52cb575874aee875656deb12d0e40318c8",
  "ghost/peach": "cb7d5fe3570e0fb54ad63c861d1e05696719a6f3f455b715fd926429940590c9",
  "robot/cobalt": "df52dc0e3afdb1b76d525408ebf5ae7817a9baa358169b3b7efa60c098c08c8f",
  "robot/copper": "2b5744bb0d52f09255de93511a2e4d2a29f186fda1c743c77707dbd9b23bc974",
  "robot/lemon": "4194a214a093c11d30795041e00e8b9448a16e4c46adcb509ea5baae2d2a4271",
  "cat/marmalade": "622221cc5ed9237436ffa9be91feb19bf2f9dc7a7360c43a99c014eceb66dea2",
  "cat/smoke": "49bbc9ea402e657e39a6ecefdfeb6dc80d103dfce1cf93158d27a2d75eccd468",
  "cat/tuxedo": "eabdc3ca1bc60d9203e468c5b85eba477d9d7d277dc29d77cc4cd79352b504d3",
  "frog/meadow": "8ed0b3df2d65b85e66e54fac76724727869b330171fd07f006e3bea9044aa1ae",
  "frog/cobalt": "9874dc0269d97d861e22d42458209d7f56acda3549f0094c64166e6c80039359",
  "frog/tomato": "e5d78d11764b290c53dcb801b01b1d56563052938aaae10c504fe8cb73b78501",
  "mushroom/umber": "4957617c27eb2ebf37221f5ddd1fb604cb66febdbc5a3372ba67eb24d973c3bf",
  "mushroom/glowcap": "cf83dcdf98c6afedfca49ac795a9be6d8b15bd8f8b98f149cb32d7f60a1896a1",
  "mushroom/amethyst": "c48f433d5f604bb38d5fc482753811276eb76f3ae1d676d7e3c782ef45941f59",
  "turtle/pond": "4a0c3f8ee6bf91f5a7ca0c02fd523761462f729fe9c64bb4381d173e94f12b06",
  "turtle/honey": "8828e78bb2b31c7daf2eaaa7fda5ae9e0044c408165611e125c31068ac8c777d",
  "turtle/blueberry": "966596302fab50f4fb81112382face853014c3d7ecd34aee0c79ff4ff96ce910",
  "bat/dusk": "87963fa6c07353d769d7d32e6ea30008f0f8083d97c73966846d421b003b8d29",
  "bat/cocoa": "6ea2a1cafcc8e25c8124bc7e4b82857f46acca0b97bb4e432bc42f06a95fc789",
  "bat/mist": "d1587629cfa63f5e818e87488455cbb3f53029229966c648a3250b4f9288704d",
  "penguin/tuxedo": "7b623437f8592bd858d779523ea18b65e63ba9fc06223c0090de7ce413cd8981",
  "penguin/ice": "1a1f3ef98974f1ff702f14d915878b58c502e30a98c519f2c20a5614d491caaa",
  "penguin/gentoo": "1c4e224f4f408892b34db95ccf3ae2bbc183a1f7b661e137a6ec7e3e20dc7759",
  "fox/russet": "91d2397ab8c84a453494ae6ec50f761027f91b951f7fe9a526d612ad07f8c53e",
  "fox/arctic": "0cd809cd54cf63e340e5d2171e8b0d34b6f83af7568714f4b43ddfc7f13d0276",
  "fox/silver": "c3bd7c66789e4e2ed3803ab1ef600961bd2d313dd5a55834e0fe1ab29202dcc0",
  "turkey/autumn": "e6ef254dac6d80fe30ca37940052d237b66217bd3fb08d0e9380218fe9182cb7",
  "turkey/heritage": "1423a49bbd71514c08e0ec29e48456a3d3ec270faa0744958b3ae9e96b829061",
  "turkey/harvest": "b476c31f34631b3049dd7e4a61e6f97f1e432d93f357495e1e165d7977bd27b1",
  "pikachu/classic": "e66cbe3db01cbf706b1ef472214293c1e1533c47bf6a1ee06de801f9aaf7ae91",
  "pikachu/shiny": "e2db62e1784719c4640620319820a1ad4abc79eb086b7e8289f62d2e71a34c92",
  "charmander/classic": "053e85e2912a17f413ebb9283c8c9eed77e6ed8029a51b89c8050a51472e03ae",
  "charmander/shiny": "0eed6937e260fe2a24919b7a27700e732c3404f419a80c857a35f2a6db8939c4",
  "bulbasaur/classic": "90f7e92f46cbbb6959dc072a5e08b94ce6a1fea494517cab76c8a6b71b2e2b83",
  "bulbasaur/shiny": "5be1b80e0e93fbd0ede0d3a6760e973079f7618d152d48ca7c5f9a512dcc8745",
  "squirtle/classic": "5ef03041e090a53dbc628612cedd4b797857304208ec84e11bfb58aff942ec4f",
  "squirtle/shiny": "0742ff241f0872b9536e1e5d2a79eb278e490113e967ea1f66e3532b26369bd0",
  "chespin/classic": "fedf567708d4e6e10173fe8da35c98d74a36a7f7f54a7a681450f992b16bea93",
  "chespin/shiny": "70e037787d75defaf3ebd2e1ac8b99f52eaa766252523e73fce839e609acacf7",
  "fennekin/classic": "3e73f907d8148105837c690acc8ee8aa6ba05d0bae2e30f9aa416b2947a442a8",
  "fennekin/shiny": "9fb385f69f6d857bb6edece64d1b5464103027d0a98dc8c20975bae35ad66407",
  "froakie/classic": "6eec5eb8ff261f37cdbc0412eb7bcb57c78ecb6221bf98abe3a9e3b3fc4648f9",
  "froakie/shiny": "04da738219e1618952e7c18c35d7bb2083e179ae94f34d2ec315d1b43ce1f07b",
};

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

test("every colourway's GIF with the default traits is byte for byte what it was before traits", () => {
  const found: Record<string, string> = {};
  for (const critter of critters) {
    for (const way of critter.colourways) found[`${critter.id}/${way.id}`] = hash(encodeGif(critter, way.id));
  }
  assert.deepEqual(found, HASHES);
});

test("asking for the default traits explicitly changes nothing", () => {
  for (const critter of critters) {
    const way = critter.colourways[0].id;
    assert.equal(hash(encodeGif(critter, way, { ...DEFAULT_TRAITS })), HASHES[`${critter.id}/${way}`]);
  }
});
