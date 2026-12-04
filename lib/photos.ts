/**
 * Real photographs used on the public site. All come from Unsplash under the free Unsplash License
 * (https://unsplash.com/license) and are served from Unsplash's image CDN, as Unsplash asks.
 */
export const PHOTOS = {
  hero: "photo-1748063578185-3d68121b11ff", // modern house at dusk
  newListings: "photo-1760235674447-fe0cc115b697", // apartment building with balconies
  newProjects: "photo-1508450859948-4e04fabaa4ea", // building under construction
  residential: "photo-1757924461488-ef9ad0670978", // living room
  commercial: "photo-1497366811353-6870744d04b2", // office floor
  land: "photo-1747854805840-9be7d5e360e6", // development plots
  industrial: "photo-1772299121503-cd62a57e3a26", // empty warehouse
  review: "photo-1503387762-592deb58ef4e", // professional reviewing drawings
  lowPrice: "photo-1784853879843-f3c5aacf2569", // apartment block
  gulshan: "photo-1657145927807-c6d97b986a15",
  banani: "photo-1759472018220-d6e258796fce",
  purbachal: "photo-1780345493576-ed325a2dd2d6", // Kuril Flyover, start of the Purbachal Expressway (Md. Ashraful Kabir, Unsplash)
  dhanmondi: "photo-1794863180091-f8f03f95bc62",
  bashundhara: "photo-1780345493603-f99734ebd936",
  uttara: "photo-1630987871777-f7b2d62894d0",
  business: "photo-1758448500688-3ababa93fd67", // office lobby
  landowner: "photo-1653663786108-21ca52a24171", // aerial green land
  nrb: "photo-1773332598413-a6d5279d1ae8", // working on a laptop
  professionals: "photo-1758518731462-d091b0b4ed0d" // signing at a table
} as const;

export type PhotoKey = keyof typeof PHOTOS;

export function photo(key: PhotoKey, w = 1200, h?: number) {
  return `https://images.unsplash.com/${PHOTOS[key]}?auto=format&fit=crop&q=72&w=${w}${h ? `&h=${h}` : ""}`;
}

/** Stock photo pools for listings whose publisher has not uploaded photos yet (prototype only). */
export const LISTING_PHOTOS = {
  residentialExterior: ["photo-1525953776754-6c4b7ee655ab", "photo-1512845296467-183ccf124347", "photo-1775733924031-521cd86c69cc", "photo-1521208059781-bcf3fd4d1245", "photo-1651752523215-9bf678c29355", "photo-1760235674447-fe0cc115b697", "photo-1784853879843-f3c5aacf2569", "photo-1545324418-cc1a3fa10c00", "photo-1624204386084-dd8c05e32226", "photo-1580216643062-cf460548a66a", "photo-1612637968894-660373e23b03"],
  project: ["photo-1508450859948-4e04fabaa4ea", "photo-1485083269755-a7b559a4fe5e", "photo-1774931363306-5a896cd4dd02", "photo-1535732759880-bbd5c7265e3f"],
  commercialExterior: ["photo-1576731753569-3e93a228048c", "photo-1600531529272-023c4b821f14", "photo-1470075801209-17f9ec0cada6", "photo-1764675908749-0bba93394698", "photo-1486406146926-c627a92ad1ab"],
  commercialInterior: ["photo-1497366754035-f200968a6e72", "photo-1758448500688-3ababa93fd67", "photo-1579487785973-74d2ca7abdd5", "photo-1497366811353-6870744d04b2"],
  land: ["photo-1495107334309-fcf20504a5ab", "photo-1587745890135-20db8c79b027", "photo-1653663786108-21ca52a24171", "photo-1747854805840-9be7d5e360e6"],
  industrial: ["photo-1553413077-190dd305871c", "photo-1587293852726-70cdb56c2866", "photo-1772299121503-cd62a57e3a26"],
  living: ["photo-1583847268964-b28dc8f51f92", "photo-1741764014072-68953e93cd48", "photo-1616047006789-b7af5afb8c20", "photo-1738168279272-c08d6dd22002", "photo-1772797583328-f83bc3f94f80"],
  bedroom: ["photo-1616594039964-ae9021a400a0", "photo-1615874959474-d609969a20ed", "photo-1778731525620-ae459167c176"],
  kitchen: ["photo-1600489000022-c2086d79f9d4", "photo-1556911220-bff31c812dba", "photo-1786053538161-501fbdd89629", "photo-1617228069096-4638a7ffc906", "photo-1484154218962-a197022b5858", "photo-1785535573585-8f962fa3cda5"]
} as const;

export function photoById(id: string, w = 900) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&q=72&w=${w}`;
}
