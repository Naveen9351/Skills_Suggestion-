/**
 * Skill canonicalization utility.
 * Maps common acronyms and short names to their full technical names.
 */
const CANONICAL_MAP: Record<string, string> = {
  'js': 'JavaScript',
  'ts': 'TypeScript',
  'py': 'Python',
  'rb': 'Ruby',
  'go': 'Golang',
  'rs': 'Rust',
  'cs': 'C#',
  'cpp': 'C++',
  'sap': 'SAP ERP',
  'aws': 'Amazon Web Services',
  'gcp': 'Google Cloud Platform',
  'k8s': 'Kubernetes',
  'ml': 'Machine Learning',
  'ai': 'Artificial Intelligence',
  'nlp': 'Natural Language Processing',
  'cv': 'Computer Vision',
  'db': 'Database',
  'sql': 'Structured Query Language',
  'rn': 'React Native',
  'cd': 'Continuous Delivery',
  'ci': 'Continuous Integration',
  'cicd': 'CI/CD',
  'gh': 'GitHub',
  'gl': 'GitLab',
  'actions': 'GitHub Actions',
};

/**
 * Canonicalize a skill name by expanding acronyms.
 */
export function canonicalize(name: string): string {
  const normalized = name.toLowerCase().trim();
  return CANONICAL_MAP[normalized] || name;
}

/**
 * Check if a name is an acronym that needs expansion.
 */
export function isAcronym(name: string): boolean {
  return name.toLowerCase() in CANONICAL_MAP;
}
