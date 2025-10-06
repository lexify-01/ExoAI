import { SOLAR_SYSTEM_PLANETS } from './solarSystemKnowledge';
import { formatStructuredResponse } from './responseFormatter';

export function handleSolarSystemPlanetQuestion(query: string, lowerQuery: string): string | null {
  // Handle general solar system planet questions
  if (lowerQuery.includes('what is') || lowerQuery.includes('tell me about')) {
    for (const [key, planet] of Object.entries(SOLAR_SYSTEM_PLANETS)) {
      if (lowerQuery.includes(key)) {
        const tempInfo = planet.tempRange
          ? `**Temperature:** ${planet.tempRange[0]}-${planet.tempRange[1]}K (${planet.tempRange[0] - 273}°C to ${planet.tempRange[1] - 273}°C)\n`
          : '';

        const searchSuggestions = planet.tempRange
          ? `- "How many planets are as cold as ${planet.name}?"\n- "Find planets the size of ${planet.name}"`
          : `- "Find planets the size of ${planet.name}"`;

        const answer = `**${planet.name}** is a ${planet.type.replace('_', ' ')} in our solar system.

**Size:** ${planet.radiusEarths}× Earth's radius
${tempInfo}
${planet.description}

**Why this matters:** ${planet.exoplanetContext}

---

**Search NASA's exoplanet database?** Ask:
${searchSuggestions}`;

        return formatStructuredResponse({
          answer,
          how: [
            `Retrieved information about ${planet.name}`,
            'Provided context relevant to exoplanet research',
            'Suggested related database searches'
          ]
        });
      }
    }
  }

  return null;
}
