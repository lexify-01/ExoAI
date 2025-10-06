import type { ExoplanetData, ChatMessageType } from '../types';

export interface ConversationContext {
  recentTopics: string[];
  recentPlanets: string[];
  recentMissions: string[];
  lastQueryType: string | null;
  userPreferences: {
    detailLevel: 'brief' | 'detailed' | 'technical';
    topicsOfInterest: string[];
  };
}

export class ContextTracker {
  private context: ConversationContext;
  private messageHistory: ChatMessageType[];

  constructor() {
    this.context = {
      recentTopics: [],
      recentPlanets: [],
      recentMissions: [],
      lastQueryType: null,
      userPreferences: {
        detailLevel: 'detailed',
        topicsOfInterest: []
      }
    };
    this.messageHistory = [];
  }

  addMessage(message: ChatMessageType) {
    this.messageHistory.push(message);
    if (this.messageHistory.length > 20) {
      this.messageHistory.shift();
    }

    if (message.role === 'user') {
      this.updateContextFromQuery(message.content);
    }
  }

  private updateContextFromQuery(query: string) {
    const lowerQuery = query.toLowerCase();

    const planetMatches = query.match(/\b(Kepler|TOI|K2|EPIC|KOI)[-\s]\d+[\s]?[a-z]?\b/gi);
    if (planetMatches) {
      planetMatches.forEach(planet => {
        if (!this.context.recentPlanets.includes(planet)) {
          this.context.recentPlanets.unshift(planet);
          if (this.context.recentPlanets.length > 5) {
            this.context.recentPlanets.pop();
          }
        }
      });
    }

    const missions = ['Kepler', 'TESS', 'K2', 'NEOSSAT'];
    missions.forEach(mission => {
      if (lowerQuery.includes(mission.toLowerCase())) {
        if (!this.context.recentMissions.includes(mission)) {
          this.context.recentMissions.unshift(mission);
          if (this.context.recentMissions.length > 3) {
            this.context.recentMissions.pop();
          }
        }
      }
    });

    const topics = [
      'habitable', 'temperature', 'size', 'radius', 'orbit', 'period',
      'detection', 'transit', 'atmosphere', 'life', 'water'
    ];
    topics.forEach(topic => {
      if (lowerQuery.includes(topic)) {
        if (!this.context.recentTopics.includes(topic)) {
          this.context.recentTopics.unshift(topic);
          if (this.context.recentTopics.length > 5) {
            this.context.recentTopics.pop();
          }
        }
      }
    });

    if (lowerQuery.includes('more detail') || lowerQuery.includes('technical')) {
      this.context.userPreferences.detailLevel = 'technical';
    } else if (lowerQuery.includes('brief') || lowerQuery.includes('summary')) {
      this.context.userPreferences.detailLevel = 'brief';
    }
  }

  getContext(): ConversationContext {
    return { ...this.context };
  }

  hasDiscussedPlanet(planetName: string): boolean {
    return this.context.recentPlanets.some(p =>
      p.toLowerCase().includes(planetName.toLowerCase())
    );
  }

  hasDiscussedMission(mission: string): boolean {
    return this.context.recentMissions.includes(mission);
  }

  generateContextualFollowUp(): string[] {
    const suggestions: string[] = [];

    if (this.context.recentPlanets.length > 1) {
      suggestions.push(`Compare ${this.context.recentPlanets[0]} and ${this.context.recentPlanets[1]}`);
    }

    if (this.context.recentMissions.length > 0) {
      const mission = this.context.recentMissions[0];
      suggestions.push(`Tell me more about the ${mission} mission`);
    }

    if (this.context.recentTopics.includes('habitable')) {
      suggestions.push('Which planets are most likely to support life?');
    }

    if (this.context.recentTopics.includes('temperature')) {
      suggestions.push('Show me planets with Earth-like temperatures');
    }

    if (suggestions.length === 0) {
      suggestions.push('What are the most interesting recent discoveries?');
      suggestions.push('How do we detect exoplanets?');
    }

    return suggestions.slice(0, 3);
  }

  getRecentPlanets(): string[] {
    return [...this.context.recentPlanets];
  }

  reset() {
    this.context = {
      recentTopics: [],
      recentPlanets: [],
      recentMissions: [],
      lastQueryType: null,
      userPreferences: {
        detailLevel: 'detailed',
        topicsOfInterest: []
      }
    };
    this.messageHistory = [];
  }

  generateGreeting(): string {
    const greetings = [
      "Hi! I'm ExoGPT, your guide to NASA's exoplanet data. All my responses come exclusively from the NASA Exoplanet Archive (Kepler, TESS, and K2 missions). What would you like to explore?",
      "Hello! I analyze data from NASA's official Exoplanet Archive databases. Every answer I provide is sourced directly from Kepler, TESS, and K2 mission data. What can I help you discover?",
      "Welcome! I'm ExoGPT, powered by NASA Exoplanet Archive data. My responses are based solely on official data from the Kepler, TESS, and K2 missions. Ask me anything!",
      "Hey there! I work exclusively with NASA's Exoplanet Archive databases (Kepler, TESS, K2). All information comes directly from these official sources. What would you like to know?"
    ];

    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  shouldProvideAdditionalContext(query: string): boolean {
    const lowerQuery = query.toLowerCase();

    if (this.context.recentPlanets.length > 0 && lowerQuery.includes('it')) {
      return true;
    }

    if (this.context.recentMissions.length > 0 && (lowerQuery.includes('that mission') || lowerQuery.includes('those'))) {
      return true;
    }

    return false;
  }

  resolvePronouns(query: string): string {
    let resolved = query;
    const lowerQuery = query.toLowerCase();

    if (this.context.recentPlanets.length > 0) {
      if (lowerQuery.includes(' it ') || lowerQuery.startsWith('it ')) {
        resolved = resolved.replace(/\bit\b/gi, this.context.recentPlanets[0]);
      }
    }

    return resolved;
  }
}

export const conversationTracker = new ContextTracker();
