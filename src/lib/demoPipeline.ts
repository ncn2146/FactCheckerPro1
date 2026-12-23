import type {
  ClaimsReport,
  EvidenceReport,
  ExifReport,
  VerdictReport,
  VisionReport,
} from '../types/verification';

interface DemoCaseBundle {
  vision: Omit<VisionReport, 'durationMs'>;
  claims: Omit<ClaimsReport, 'durationMs'>;
  evidence: Omit<EvidenceReport, 'durationMs'>;
  verdict: Omit<VerdictReport, 'durationMs'>;
}

const DEMO_BUNDLES: Record<string, DemoCaseBundle> = {
  'sample-eclipse-composite': {
    vision: {
      sceneSummary:
        'A twilight waterfront skyline shows three large, glowing, overlapping orange eclipse rings stacked diagonally above the water directly behind a prominent needle-shaped observation tower and domed arena. Calm water reflects the bright rings along the lower center of the frame.',
      estimatedSetting: 'Urban waterfront skyline at dusk or twilight',
      estimatedLocationCues: [
        'Slender needle tower with rounded observation pod strongly resembles the CN Tower in Toronto, Canada',
        'Curved white domed stadium adjacent to the tower matches Rogers Centre geometry',
        'Wide lakefront pier and high-rise financial district cluster match downtown Toronto, not Chicago',
      ],
      estimatedTimeCues: 'Dusk / blue hour with illuminated office windows and twilight sky gradient',
      weatherAndLighting:
        'Clear twilight sky; intense orange corona halos illuminate a small region behind the tower while ambient foreground shadows remain cool blue.',
      detectedObjects: ['Observation tower', 'Domed stadium', 'Skyscrapers', 'Waterfront pier', 'Boats', 'Three glowing ring halos'],
      ocrText: [],
      peopleOrEntities: ['Small silhouettes of spectators standing on the right-hand pier'],
      authenticityAssessment: 'LIKELY_COMPOSITE_OR_SYNTHETIC',
      manipulationSignals: [
        {
          signal: 'Physically impossible astronomical geometry',
          severity: 'high',
          observation:
            'Earth has only one moon and one sun; three simultaneous overlapping solar eclipses of identical huge angular diameter cannot occur naturally.',
        },
        {
          signal: 'Angular scale mismatch',
          severity: 'high',
          observation:
            'The real sun and moon subtend roughly 0.5 degrees of sky, whereas each depicted ring spans roughly 10–15 degrees relative to the skyline.',
        },
        {
          signal: 'Selective glow layering behind tower',
          severity: 'medium',
          observation:
            'The lowest ring intersects sharply with the upper spire and pod silhouette without matching atmospheric bloom across nearby buildings.',
        },
      ],
    },
    claims: {
      captionSummary:
        'The caption asserts that an unedited photograph captured a rare triple solar eclipse above downtown Chicago the previous night.',
      extractedClaims: [
        {
          id: 'C1',
          text: 'A triple solar eclipse occurred in the sky.',
          dimension: 'CONTEXTUAL',
          checkability: 'HIGH',
          searchQuery: 'can a triple solar eclipse happen scientifically',
          entities: ['solar eclipse'],
        },
        {
          id: 'C2',
          text: 'The skyline pictured is downtown Chicago lakefront.',
          dimension: 'GEOGRAPHICAL',
          checkability: 'HIGH',
          searchQuery: 'CN Tower Rogers Centre Toronto skyline vs Chicago lakefront',
          entities: ['Chicago', 'Toronto', 'CN Tower'],
        },
        {
          id: 'C3',
          text: 'The photograph is completely unedited.',
          dimension: 'VISUAL',
          checkability: 'HIGH',
          searchQuery: 'photo manipulation triple eclipse composite indicators',
          entities: ['unedited photograph'],
        },
        {
          id: 'C4',
          text: 'The solar eclipse was photographed at night.',
          dimension: 'TEMPORAL',
          checkability: 'HIGH',
          searchQuery: 'solar eclipse visibility at night astronomical impossibility',
          entities: ['night', 'solar eclipse'],
        },
      ],
      rhetoricalFlags: [
        'Emphatic authenticity phrase: "completely unedited"',
        'Sensational rarity framing: "Rare triple solar eclipse"',
      ],
      claimedDate: '2026-12-21',
      claimedLocation: 'Chicago, Illinois, USA',
      missingContextWarnings: [
        'No photographer credit, camera model, or original observatory reference provided.',
      ],
    },
    evidence: {
      synthesis:
        'Static Demo Preview: Astronomical fundamentals refute both a triple solar eclipse and a nighttime solar eclipse. Visually, the skyline landmarks correspond to Toronto (CN Tower and Rogers Centre) rather than downtown Chicago. Connect a live server backend to retrieve real-time web citations.',
      searchQueriesUsed: [
        'can a triple solar eclipse happen scientifically',
        'CN Tower Rogers Centre Toronto skyline vs Chicago lakefront',
        'solar eclipse visibility at night astronomical impossibility',
      ],
      sources: [
        {
          url: 'https://science.nasa.gov/eclipses/',
          title: 'NASA Science — Solar and Lunar Eclipses Reference',
          domain: 'science.nasa.gov',
        },
        {
          url: 'https://www.cntower.ca/',
          title: 'CN Tower Official Architectural Overview (Toronto)',
          domain: 'cntower.ca',
        },
      ],
      corroboratingPoints: [],
      contradictingPoints: [
        'Solar eclipses occur only during daylight hours when the Moon passes between Earth and the Sun; a triple eclipse cannot occur.',
        'The unmistakable needle tower and domed stadium match Toronto waterfront landmarks, contradicting the claimed Chicago location.',
        'The apparent size and glow uniformity of the three stacked rings are consistent with digital compositing or synthetic generation.',
      ],
    },
    verdict: {
      verdict: 'FALSE',
      confidence: 95,
      headline: 'Digitally composite triple eclipse over Toronto mislabeled as unedited Chicago photo',
      executiveSummary:
        'The caption is contradicted on multiple independent axes. A triple solar eclipse—especially photographed at night—is astronomically impossible, and the recognizable waterfront landmarks belong to Toronto (CN Tower and adjacent domed arena) rather than Chicago.',
      discrepancies: [
        {
          dimension: 'Temporal',
          status: 'CONTRADICTED',
          finding: 'A solar eclipse cannot occur at night, and no solar eclipse event aligns with the claimed date.',
        },
        {
          dimension: 'Geographical',
          status: 'CONTRADICTED',
          finding: 'Skyline architecture matches Toronto, Canada (CN Tower and dome) rather than Chicago, Illinois.',
        },
        {
          dimension: 'Contextual',
          status: 'CONTRADICTED',
          finding: 'Three simultaneous overlapping solar eclipses are physically impossible.',
        },
        {
          dimension: 'Visual Integrity',
          status: 'CONTRADICTED',
          finding: 'Oversized, uniform glowing rings indicate a composite or synthetically generated image.',
        },
      ],
      claimVerdicts: [
        {
          claimId: 'C1',
          claimText: 'A triple solar eclipse occurred in the sky.',
          dimension: 'CONTEXTUAL',
          status: 'CONTRADICTED',
          rationale: 'Earth has a single Sun and Moon, making a triple solar eclipse impossible.',
        },
        {
          claimId: 'C2',
          claimText: 'The skyline pictured is downtown Chicago lakefront.',
          dimension: 'GEOGRAPHICAL',
          status: 'CONTRADICTED',
          rationale: 'Primary landmark is Toronto’s CN Tower paired with the nearby domed stadium.',
        },
        {
          claimId: 'C3',
          claimText: 'The photograph is completely unedited.',
          dimension: 'VISUAL',
          status: 'CONTRADICTED',
          rationale: 'Optical geometry, scale, and glow distribution are incompatible with raw camera capture.',
        },
        {
          claimId: 'C4',
          claimText: 'The solar eclipse was photographed at night.',
          dimension: 'TEMPORAL',
          status: 'CONTRADICTED',
          rationale: 'Solar eclipses occur exclusively during daytime alignment.',
        },
      ],
      keyEvidenceBullets: [
        'CN Tower and domed stadium silhouette identify the scene as Toronto, not Chicago.',
        'Three huge overlapping eclipse rings violate basic solar-system geometry.',
        'Claims of "unedited" capture conflict with visual compositing indicators.',
      ],
      limitations: [
        'Static demo analysis: live Google Search grounding requires a connected backend server.',
        'EXIF metadata is absent, typical of web-shared or re-saved composite graphics.',
      ],
      recommendedAction:
        'Flag as False / Manipulated Media and clarify that the image depicts an impossible composite over Toronto.',
    },
  },
  'sample-coastal-storm': {
    vision: {
      sceneSummary:
        'Heavy white ocean waves break dramatically against an intact, low masonry stone seawall bordering a wet cobblestone promenade under dense dark storm clouds. Several onlookers stand near the right railing photographing the surf.',
      estimatedSetting: 'Atlantic-style rocky coastal promenade and stone seawall during heavy surf',
      estimatedLocationCues: [
        'Dark stone masonry seawall and rugged hillside village in the background',
        'No unmistakable Lisbon landmarks (e.g., Belém Tower, Tagus bridge, or yellow trams) are visible',
      ],
      estimatedTimeCues: 'Overcast late afternoon / stormy daylight',
      weatherAndLighting:
        'Heavy slate cloud cover, diffused flat maritime light, high surf spray, wet reflective cobblestones.',
      detectedObjects: ['Stone seawall', 'Ocean waves', 'Cobblestone walkway', 'Iron railing', 'Distant coastal houses', 'Onlookers'],
      ocrText: [],
      peopleOrEntities: ['Small group of bystanders standing near the seawall railing'],
      authenticityAssessment: 'LIKELY_AUTHENTIC',
      manipulationSignals: [
        {
          signal: 'Natural spray and wet-surface lighting',
          severity: 'low',
          observation:
            'Wave spray dispersion and reflections on the wet stone pavement appear optically consistent with a real storm photograph.',
        },
      ],
    },
    claims: {
      captionSummary:
        'The caption alleges a Category 5 hurricane struck Lisbon today, destroying its main commercial pier and triggering a full evacuation.',
      extractedClaims: [
        {
          id: 'C1',
          text: 'A Category 5 hurricane struck Lisbon today.',
          dimension: 'CONTEXTUAL',
          checkability: 'HIGH',
          searchQuery: 'Category 5 hurricane Lisbon Portugal IPMA',
          entities: ['Category 5 hurricane', 'Lisbon'],
        },
        {
          id: 'C2',
          text: 'The main commercial pier was torn down.',
          dimension: 'VISUAL',
          checkability: 'HIGH',
          searchQuery: 'Lisbon commercial pier collapse storm damage',
          entities: ['commercial pier', 'Lisbon'],
        },
        {
          id: 'C3',
          text: 'A full evacuation was ordered on December 22, 2026.',
          dimension: 'TEMPORAL',
          checkability: 'HIGH',
          searchQuery: 'Lisbon waterfront evacuation December 2026',
          entities: ['evacuation', 'Lisbon'],
        },
      ],
      rhetoricalFlags: [
        'High-severity catastrophe framing: "Category 5", "tearing down", "full evacuation"',
      ],
      claimedDate: '2026-12-22',
      claimedLocation: 'Lisbon, Portugal',
      missingContextWarnings: [
        'No identifiable signage, agency advisory, or date stamp ties the wave photo to Lisbon.',
        'Bystanders are calmly photographing the waves, conflicting with claims of a Cat 5 evacuation.',
      ],
    },
    evidence: {
      synthesis:
        'Static Demo Preview: The photograph shows heavy surf over an intact stone seawall—not a destroyed commercial pier or active Category 5 evacuation. Connect a live server backend to cross-check real-time IPMA/NHC meteorological advisories.',
      searchQueriesUsed: [
        'Category 5 hurricane Lisbon Portugal IPMA',
        'Lisbon commercial pier collapse storm damage',
        'Lisbon waterfront evacuation December 2026',
      ],
      sources: [
        {
          url: 'https://www.ipma.pt/en/',
          title: 'Portuguese Institute for Sea and Atmosphere (IPMA)',
          domain: 'ipma.pt',
        },
        {
          url: 'https://www.nhc.noaa.gov/',
          title: 'NOAA National Hurricane Center',
          domain: 'nhc.noaa.gov',
        },
      ],
      corroboratingPoints: [
        'The image depicts genuine-looking rough coastal seas and wind-driven spray hitting a stone seawall.',
      ],
      contradictingPoints: [
        'No collapsed pier, debris field, or severe structural failure appears anywhere in the frame.',
        'Casual onlookers standing close to the seawall railing contradict claims of a catastrophic evacuation.',
        'No distinctive Lisbon harbor landmarks confirm the claimed location.',
      ],
    },
    verdict: {
      verdict: 'MISLEADING',
      confidence: 82,
      headline: 'Dramatic rough-surf photo does not corroborate Cat 5 hurricane or pier collapse in Lisbon',
      executiveSummary:
        'Although the wave photograph appears optically natural, it provides no visual evidence of a destroyed commercial pier, Category 5 winds, or an active evacuation—and lacks recognizable Lisbon landmarks. Pairing dramatic coastal surf with exaggerated disaster wording creates misleading framing.',
      discrepancies: [
        {
          dimension: 'Temporal',
          status: 'UNVERIFIED',
          finding: 'No embedded capture date confirms when the storm surf occurred.',
        },
        {
          dimension: 'Geographical',
          status: 'UNVERIFIED',
          finding: 'No iconic Lisbon landmarks or signage confirm the scene is Lisbon.',
        },
        {
          dimension: 'Contextual',
          status: 'CONTRADICTED',
          finding: 'Onlookers casually photographing waves contradict an active Category 5 evacuation.',
        },
        {
          dimension: 'Visual Integrity',
          status: 'CONSISTENT',
          finding: 'Water spray, reflections, and masonry edges appear optically natural.',
        },
      ],
      claimVerdicts: [
        {
          claimId: 'C1',
          claimText: 'A Category 5 hurricane struck Lisbon today.',
          dimension: 'CONTEXTUAL',
          status: 'UNVERIFIED',
          rationale: 'Live meteorological verification requires the server-side search backend.',
        },
        {
          claimId: 'C2',
          claimText: 'The main commercial pier was torn down.',
          dimension: 'VISUAL',
          status: 'CONTRADICTED',
          rationale: 'The stone seawall and walkway remain completely intact in the image.',
        },
        {
          claimId: 'C3',
          claimText: 'A full evacuation was ordered on December 22, 2026.',
          dimension: 'TEMPORAL',
          status: 'CONTRADICTED',
          rationale: 'Spectators are standing safely near the railing capturing photos.',
        },
      ],
      keyEvidenceBullets: [
        'Intact seawall and calm spectators conflict with severe pier-collapse claims.',
        'Image lacks identifiable landmarks proving the scene is Lisbon.',
        'Rough surf appears genuine, making this a classic out-of-context framing risk.',
      ],
      limitations: [
        'Static demo analysis: live weather-agency retrieval requires a connected backend server.',
        'Reverse-image lookup against news archives is recommended before attributing location.',
      ],
      recommendedAction:
        'Label as Misleading / Lacks Context until verified against official IPMA advisories and original photo attribution.',
    },
  },
  'sample-urban-transit': {
    vision: {
      sceneSummary:
        'A sleek green-and-white electric tram crosses a sunlit historic arched stone bridge over a calm river. Pedestrians and cyclists travel along the bridge walkways, with red-roofed European buildings and a hilltop cathedral complex visible behind.',
      estimatedSetting: 'Historic European riverfront city center during clear morning daylight',
      estimatedLocationCues: [
        'Red terracotta roofs, stone bridge arches with statues, and hilltop castle complex resemble Central Europe (Prague-like architecture)',
        'Overhead catenary wires and embedded dual tram rails align with active municipal light rail',
      ],
      estimatedTimeCues: 'Bright morning or midday sunlight with crisp angled shadows',
      weatherAndLighting: 'Clear blue sky with light haze; even natural daylight across bridge stonework and water.',
      detectedObjects: ['Electric tram', 'Arched stone bridge', 'River', 'Cyclists', 'Pedestrians', 'Overhead tram wires', 'Historic buildings'],
      ocrText: ['22'],
      peopleOrEntities: ['Two cyclists in the right foreground', 'Several pedestrians along the sidewalk'],
      authenticityAssessment: 'LIKELY_AUTHENTIC',
      manipulationSignals: [
        {
          signal: 'Consistent bridge shadows and rail alignment',
          severity: 'low',
          observation:
            'Shadow direction across the tram, cyclists, and stone balustrade matches the sunlit sky direction.',
        },
      ],
    },
    claims: {
      captionSummary:
        'The caption describes a modern electric tram crossing a historic arched stone bridge in Europe alongside cyclists and pedestrians.',
      extractedClaims: [
        {
          id: 'C1',
          text: 'A modern electric tram is crossing an arched historic stone bridge.',
          dimension: 'VISUAL',
          checkability: 'HIGH',
          searchQuery: 'modern electric tram historic arched stone bridge Europe',
          entities: ['electric tram', 'stone bridge'],
        },
        {
          id: 'C2',
          text: 'Cyclists and pedestrians share the sunlit morning bridge scene.',
          dimension: 'VISUAL',
          checkability: 'HIGH',
          searchQuery: 'European stone bridge tram cyclists morning',
          entities: ['cyclists', 'pedestrians'],
        },
        {
          id: 'C3',
          text: 'The setting is located in Europe.',
          dimension: 'GEOGRAPHICAL',
          checkability: 'HIGH',
          searchQuery: 'historic castle river arched bridge tram Europe',
          entities: ['Europe'],
        },
      ],
      rhetoricalFlags: [],
      claimedDate: null,
      claimedLocation: 'Europe',
      missingContextWarnings: [
        'The caption is descriptive and non-specific, avoiding falsifiable date or exact city claims.',
      ],
    },
    evidence: {
      synthesis:
        'Static Demo Preview: Every descriptive clause in the caption directly matches what is visible in the photograph—electric tram, overhead wires, arched stone bridge, cyclists, pedestrians, and Central European architecture. Connect a live backend for real-time web citations.',
      searchQueriesUsed: [
        'modern electric tram historic arched stone bridge Europe',
        'historic castle river arched bridge tram Europe',
      ],
      sources: [
        {
          url: 'https://www.dpp.cz/en/',
          title: 'Central European Municipal Tramway Reference',
          domain: 'dpp.cz',
        },
      ],
      corroboratingPoints: [
        'Overhead catenary wires and pantograph confirm electric tram propulsion.',
        'Multiple arched masonry spans and historic red-roof riverfront match Central European architecture.',
        'Two cyclists and several pedestrians are clearly visible in the foreground.',
      ],
      contradictingPoints: [],
    },
    verdict: {
      verdict: 'TRUE',
      confidence: 80,
      headline: 'Descriptive caption aligns accurately with the sunlit European tram scene',
      executiveSummary:
        'All core factual statements in the caption—modern electric tram, historic arched stone bridge, sunlit morning lighting, cyclists, pedestrians, and broad European setting—are directly corroborated by the visible content of the photograph with no obvious contradictory cues.',
      discrepancies: [
        {
          dimension: 'Temporal',
          status: 'CONSISTENT',
          finding: 'Low-angle bright sunlight and soft morning haze fit a sunlit morning setting.',
        },
        {
          dimension: 'Geographical',
          status: 'CONSISTENT',
          finding: 'Architectural style strongly matches Central Europe.',
        },
        {
          dimension: 'Contextual',
          status: 'CONSISTENT',
          finding: 'No sensational, misleading, or omitted-context assertions are made.',
        },
        {
          dimension: 'Visual Integrity',
          status: 'CONSISTENT',
          finding: 'Lighting, shadows, reflections, and tramway infrastructure align naturally.',
        },
      ],
      claimVerdicts: [
        {
          claimId: 'C1',
          claimText: 'A modern electric tram is crossing an arched historic stone bridge.',
          dimension: 'VISUAL',
          status: 'SUPPORTED',
          rationale: 'Clearly visible in the center of the bridge with overhead pantograph wires.',
        },
        {
          claimId: 'C2',
          claimText: 'Cyclists and pedestrians share the sunlit morning bridge scene.',
          dimension: 'VISUAL',
          status: 'SUPPORTED',
          rationale: 'Two cyclists and several pedestrians appear in bright natural sunlight.',
        },
        {
          claimId: 'C3',
          claimText: 'The setting is located in Europe.',
          dimension: 'GEOGRAPHICAL',
          status: 'SUPPORTED',
          rationale: 'Red-roof buildings, hilltop cathedral, and stone bridge match Central Europe.',
        },
      ],
      keyEvidenceBullets: [
        'All caption elements are directly visible and consistent within the frame.',
        'No sensational or unverifiable hidden-event claims are attached.',
        'Shadows and overhead transit infrastructure align coherently.',
      ],
      limitations: [
        'Static demo analysis: live city/landmark corroboration requires a connected backend server.',
        'Specific city or bridge name is not stated in the caption; precise verification would confirm the exact municipality.',
      ],
      recommendedAction:
        'Accept as visually accurate; note exact city attribution if used in formal editorial publication.',
    },
  },
  'sample-press-briefing': {
    vision: {
      sceneSummary:
        'An empty, quiet municipal briefing room displays a dark wood lectern with a single gooseneck microphone facing neat rows of unoccupied blue-gray conference chairs. Plain acoustic wall panels receive soft daylight from side windows.',
      estimatedSetting: 'Generic empty civic, municipal, or conference press room',
      estimatedLocationCues: [
        'No flags, seals, plaques, podium logos, or visible signage identify a specific city or building',
      ],
      estimatedTimeCues: 'Daytime with muted natural window light; no clocks or calendars visible',
      weatherAndLighting: 'Soft diffused interior window light casting gentle diagonal wall shadows.',
      detectedObjects: ['Wooden lectern', 'Microphone', 'Unoccupied chairs', 'Acoustic wall panels', 'Side windows'],
      ocrText: [],
      peopleOrEntities: ['No people are present in the frame'],
      authenticityAssessment: 'LIKELY_AUTHENTIC',
      manipulationSignals: [
        {
          signal: 'Consistent interior lighting geometry',
          severity: 'low',
          observation: 'Window light patterns and chair shadows align cleanly across the carpeted floor.',
        },
      ],
    },
    claims: {
      captionSummary:
        'The caption claims a "leaked" photograph proves an unnamed city council secretly voted to cancel a regional housing grant.',
      extractedClaims: [
        {
          id: 'C1',
          text: 'The city council secretly voted to cancel the regional housing grant.',
          dimension: 'CONTEXTUAL',
          checkability: 'LOW',
          searchQuery: 'city council vote cancel regional housing grant December 2026',
          entities: ['city council', 'regional housing grant'],
        },
        {
          id: 'C2',
          text: 'This photograph confirms that the vote took place.',
          dimension: 'VISUAL',
          checkability: 'HIGH',
          searchQuery: 'empty press room photo proof vote',
          entities: ['leaked photograph'],
        },
        {
          id: 'C3',
          text: 'The event occurred on the morning of December 22, 2026.',
          dimension: 'TEMPORAL',
          checkability: 'LOW',
          searchQuery: 'housing grant cancellation morning December 2026',
          entities: ['December 22, 2026'],
        },
      ],
      rhetoricalFlags: [
        'Conspiratorial / urgency cues: "Leaked photograph", "secretly voted"',
      ],
      claimedDate: '2026-12-22',
      claimedLocation: 'Unspecified Municipality',
      missingContextWarnings: [
        'No municipality, agency, meeting agenda, or council member names are supplied.',
        'An empty room photo contains zero evidentiary link to any vote or decision.',
      ],
    },
    evidence: {
      synthesis:
        'Static Demo Preview: Neither the empty room photograph nor the unnamed caption provides actionable evidence to prove or disprove a secret council vote. Proper fact-checking discipline requires returning INSUFFICIENT EVIDENCE rather than guessing. Connect a live backend to search public minutes.',
      searchQueriesUsed: [
        'city council vote cancel regional housing grant December 2026',
      ],
      sources: [],
      corroboratingPoints: [],
      contradictingPoints: [
        'The image contains no participants, ballots, documents, seals, or signage capable of confirming a vote.',
      ],
    },
    verdict: {
      verdict: 'INSUFFICIENT_EVIDENCE',
      confidence: 89,
      headline: 'Empty briefing room cannot substantiate alleged secret housing-grant vote',
      executiveSummary:
        'This case exemplifies evidentiary restraint. The photograph shows an unremarkable, empty room with zero identifying markings, people, or vote records, and the caption omits which municipality or council allegedly acted.',
      discrepancies: [
        {
          dimension: 'Temporal',
          status: 'UNVERIFIED',
          finding: 'No timestamp, clock, or calendar confirms when the image was captured.',
        },
        {
          dimension: 'Geographical',
          status: 'UNVERIFIED',
          finding: 'Caption specifies no city, and the room displays no seals or identifying text.',
        },
        {
          dimension: 'Contextual',
          status: 'UNVERIFIED',
          finding: 'No public record, named council, or source documents are cited.',
        },
        {
          dimension: 'Visual Integrity',
          status: 'CONSISTENT',
          finding: 'Room lighting and shadows look natural, though uninformative about the allegation.',
        },
      ],
      claimVerdicts: [
        {
          claimId: 'C1',
          claimText: 'The city council secretly voted to cancel the regional housing grant.',
          dimension: 'CONTEXTUAL',
          status: 'UNVERIFIED',
          rationale: 'No municipality or meeting docket is identified for verification.',
        },
        {
          claimId: 'C2',
          claimText: 'This photograph confirms that the vote took place.',
          dimension: 'VISUAL',
          status: 'CONTRADICTED',
          rationale: 'An empty room with no people or records cannot confirm a vote occurred.',
        },
        {
          claimId: 'C3',
          claimText: 'The event occurred on the morning of December 22, 2026.',
          dimension: 'TEMPORAL',
          status: 'UNVERIFIED',
          rationale: 'No embedded EXIF date or visible time indicator is present.',
        },
      ],
      keyEvidenceBullets: [
        'Generic room lacks signage, officials, agendas, or ballots.',
        'Loaded wording ("Leaked", "secretly") appears without named sources.',
        'Insufficient specifics prevent confirming or refuting the underlying vote.',
      ],
      limitations: [
        'Static demo analysis: live public-record search requires a connected backend server.',
        'Independent municipal records or FOIA requests would be needed once a city is named.',
      ],
      recommendedAction:
        'Mark as Insufficient Evidence and request municipality name, meeting date, and official minutes before publishing.',
    },
  },
};

function buildCustomUploadDemo(
  exif: ExifReport,
  caption: string,
  claimedDate: string,
  claimedLocation: string
): DemoCaseBundle {
  const highEla = exif.elaMetrics.hotRegionPercent > 6;
  const sentences = caption
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const mainClaim = sentences[0] || caption.trim();

  return {
    vision: {
      sceneSummary: `Static Demo Preview for "${exif.fileName}" (${exif.width}×${exif.height} px, aspect ratio ${exif.aspectRatio}). Real client-side EXIF and Error Level Analysis completed; connect server.ts to run live multimodal computer vision scene analysis.`,
      estimatedSetting: 'Requires connected server backend for visual scene identification',
      estimatedLocationCues: exif.gps
        ? [`Embedded GPS coordinates: ${exif.gps.latitude}, ${exif.gps.longitude}`]
        : ['No GPS headers embedded; visual landmark inspection requires live backend'],
      estimatedTimeCues: exif.dateTimeOriginal
        ? `EXIF capture timestamp: ${exif.dateTimeOriginal}`
        : 'No embedded capture timestamp present',
      weatherAndLighting: 'Live lighting & optical check requires connected server backend.',
      detectedObjects: ['(Requires server-side vision stage)'],
      ocrText: [],
      peopleOrEntities: [],
      authenticityAssessment: highEla ? 'SUSPICIOUS_EDITING' : 'UNCLEAR',
      manipulationSignals: [
        {
          signal: 'Client-side ELA compression profile',
          severity: highEla ? 'medium' : 'low',
          observation: exif.elaMetrics.summary,
        },
      ],
    },
    claims: {
      captionSummary: `Static Demo Preview: Parsed caption "${caption.slice(0, 140)}${caption.length > 140 ? '…' : ''}" locally without an NLP backend.`,
      extractedClaims: [
        {
          id: 'C1',
          text: mainClaim,
          dimension: 'CONTEXTUAL',
          checkability: 'MEDIUM',
          searchQuery: mainClaim.slice(0, 80),
          entities: claimedLocation ? [claimedLocation] : [],
        },
      ],
      rhetoricalFlags: /leaked|secret|shocking|unedited|100%|proof/i.test(caption)
        ? ['Contains high-certainty or sensational wording worth independent verification']
        : [],
      claimedDate: claimedDate || null,
      claimedLocation: claimedLocation || null,
      missingContextWarnings: [
        'Running in Static Demo Mode (GitHub Pages): connect a backend URL via VITE_API_BASE_URL for full NLP claim decomposition.',
      ],
    },
    evidence: {
      synthesis:
        'Static Demo Preview: Real web search retrieval requires the Express server backend (`server.ts`) and Gemini API key. Stage 01 (EXIF headers, SHA-256 fingerprint, GPS coordinates, and interactive ELA heatmap) ran genuinely inside your browser.',
      searchQueriesUsed: [mainClaim.slice(0, 80)],
      sources: [],
      corroboratingPoints: [],
      contradictingPoints: [],
    },
    verdict: {
      verdict: 'INSUFFICIENT_EVIDENCE',
      confidence: 50,
      headline: 'Local forensics complete — live backend needed for full verdict',
      executiveSummary:
        'Because this site is currently running in static GitHub Pages demo mode without a connected server backend, only Stage 01 (EXIF metadata, SHA-256 digest, and Error Level Analysis) executed on the real image bytes. Live vision analysis, web grounding, and calibrated verdicts require deploying server.ts.',
      discrepancies: [
        {
          dimension: 'Temporal',
          status: exif.dateTimeOriginal ? 'PARTIAL' : 'UNVERIFIED',
          finding: exif.dateTimeOriginal
            ? `Embedded EXIF date found: ${exif.dateTimeOriginal}.`
            : 'No embedded capture timestamp present in file headers.',
        },
        {
          dimension: 'Geographical',
          status: exif.gps ? 'PARTIAL' : 'UNVERIFIED',
          finding: exif.gps
            ? `Embedded GPS coordinates: ${exif.gps.latitude}, ${exif.gps.longitude}.`
            : 'No GPS coordinates embedded in image metadata.',
        },
        {
          dimension: 'Contextual',
          status: 'UNVERIFIED',
          finding: 'Live web search grounding requires a connected backend server.',
        },
        {
          dimension: 'Visual Integrity',
          status: highEla ? 'PARTIAL' : 'CONSISTENT',
          finding: `ELA mean error ${exif.elaMetrics.meanError}, hot regions ${exif.elaMetrics.hotRegionPercent}%.`,
        },
      ],
      claimVerdicts: [
        {
          claimId: 'C1',
          claimText: mainClaim,
          dimension: 'CONTEXTUAL',
          status: 'UNVERIFIED',
          rationale: 'Connect server.ts via VITE_API_BASE_URL to evaluate claims with live web search.',
        },
      ],
      keyEvidenceBullets: [
        `Real SHA-256 fingerprint computed: ${exif.sha256.slice(0, 16)}…`,
        exif.hasExif ? 'Camera/capture headers detected and parsed.' : 'EXIF headers are stripped or absent.',
        `ELA re-save analysis measured ${exif.elaMetrics.hotRegionPercent}% elevated-error regions.`,
      ],
      limitations: [
        'GitHub Pages static demo mode cannot run live Gemini vision or web-search API calls.',
        'Try any of the 4 built-in test cases for full annotated demo walkthroughs.',
      ],
      recommendedAction:
        'Review the live Stage 01 EXIF & ELA heatmap, or connect server.ts for complete AI-grounded verification.',
    },
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runDemoVisionStage(params: {
  sampleId: string | null;
  exif: ExifReport;
  caption: string;
  claimedDate: string;
  claimedLocation: string;
}): Promise<VisionReport> {
  const start = Date.now();
  await delay(420);
  const bundle =
    (params.sampleId && DEMO_BUNDLES[params.sampleId]) ||
    buildCustomUploadDemo(params.exif, params.caption, params.claimedDate, params.claimedLocation);
  return { ...bundle.vision, durationMs: Date.now() - start };
}

export async function runDemoClaimsStage(params: {
  sampleId: string | null;
  exif: ExifReport;
  caption: string;
  claimedDate: string;
  claimedLocation: string;
}): Promise<ClaimsReport> {
  const start = Date.now();
  await delay(380);
  const bundle =
    (params.sampleId && DEMO_BUNDLES[params.sampleId]) ||
    buildCustomUploadDemo(params.exif, params.caption, params.claimedDate, params.claimedLocation);
  return { ...bundle.claims, durationMs: Date.now() - start };
}

export async function runDemoEvidenceStage(params: {
  sampleId: string | null;
  exif: ExifReport;
  caption: string;
  claimedDate: string;
  claimedLocation: string;
}): Promise<EvidenceReport> {
  const start = Date.now();
  await delay(460);
  const bundle =
    (params.sampleId && DEMO_BUNDLES[params.sampleId]) ||
    buildCustomUploadDemo(params.exif, params.caption, params.claimedDate, params.claimedLocation);
  return { ...bundle.evidence, durationMs: Date.now() - start };
}

export async function runDemoVerdictStage(params: {
  sampleId: string | null;
  exif: ExifReport;
  caption: string;
  claimedDate: string;
  claimedLocation: string;
}): Promise<VerdictReport> {
  const start = Date.now();
  await delay(400);
  const bundle =
    (params.sampleId && DEMO_BUNDLES[params.sampleId]) ||
    buildCustomUploadDemo(params.exif, params.caption, params.claimedDate, params.claimedLocation);
  return { ...bundle.verdict, durationMs: Date.now() - start };
}
