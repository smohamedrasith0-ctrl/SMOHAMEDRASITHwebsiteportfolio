let portfolioToken: string | null = null;

export function setPortfolioToken(token: string | null) {
  portfolioToken = token;
}

export function getPortfolioToken(): string | null {
  return portfolioToken;
}

export function clearPortfolioToken() {
  portfolioToken = null;
}
