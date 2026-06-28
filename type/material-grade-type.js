/**
 * MaterialGrade represents lumber material properties.
 * Stores elastic moduli and shear moduli for both parallel and perpendicular to grain.
 */
export default class MaterialGrade {
  constructor(name, e, e90, g, g90) {
    this.validate(name, e, e90, g, g90);
    this.name = name;      // e.g., "MGP10", "MGP12"
    this.e = e;            // Elastic modulus parallel to grain (MPa)
    this.e90 = e90;        // Elastic modulus perpendicular to grain (MPa)
    this.g = g;            // Shear modulus parallel to grain (MPa)
    this.g90 = g90;        // Shear modulus perpendicular to grain (MPa)
  }

  validate(name, e, e90, g, g90) {
    if (!name || typeof name !== 'string') {
      throw new Error('MaterialGrade: name must be a non-empty string');
    }
    if (![e, e90, g, g90].every(v => typeof v === 'number' && v > 0)) {
      throw new Error('MaterialGrade: all moduli must be positive numbers');
    }
  }
}
