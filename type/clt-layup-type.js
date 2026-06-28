/**
 * CLTLayupType represents the complete layup configuration of a CLT panel.
 * Validates that configuration is symmetric and meets method requirements.
 */
export default class CLTLayupType {
  constructor(layers = [], length = 1000, width = 1000, method = 'gamma') {
    this.validate(layers, method);
    this.name = 'CLT Layup';
    this.layers = layers;         // Array of CLTLayerType
    this.length = length;         // Panel length (mm)
    this.width = width;           // Panel width (mm) - effective width
    this.method = method;         // 'gamma' or 'shear-analogy'
  }

  validate(layers, method) {
    if (!Array.isArray(layers) || layers.length === 0) {
      throw new Error('CLTLayupType: layers must be a non-empty array');
    }

    if (method === 'gamma' && ![3, 5].includes(layers.length)) {
      throw new Error('CLTLayupType (Gamma): only 3 or 5 layers supported');
    }

    if (method === 'shear-analogy' && (layers.length < 3 || layers.length > 9)) {
      throw new Error('CLTLayupType (Shear Analogy): 3-9 layers required');
    }

    // Validate symmetry requirement
    if (!this.isSymmetric(layers)) {
      throw new Error('CLTLayupType: layers must be symmetric');
    }
  }

  /**
   * Checks if layer configuration is symmetric top-to-bottom
   */
  isSymmetric(layers) {
    const n = layers.length;
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const top = layers[i];
      const bottom = layers[n - 1 - i];

      // Check thickness and angle match
      if (top.thickness !== bottom.thickness || top.angle !== bottom.angle) {
        return false;
      }

      // Check material grade match by name
      if (top.grade.name !== bottom.grade.name) {
        return false;
      }
    }
    return true;
  }

  /**
   * Returns total panel thickness (sum of all layer thicknesses)
   */
  getTotalThickness() {
    return this.layers.reduce((sum, layer) => sum + layer.thickness, 0);
  }

  /**
   * Returns effective bending width
   */
  getBeff() {
    return this.width;
  }

  /**
   * Returns layers array
   */
  getLayers() {
    return this.layers;
  }
}
