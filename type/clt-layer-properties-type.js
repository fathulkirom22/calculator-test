/**
 * CLTLayerPropertiesType stores calculated properties for a single layer
 */
export default class CLTLayerPropertiesType {
  constructor(layerIndex, thickness, angle, isLongitudinal) {
    this.layerIndex = layerIndex;
    this.thickness = thickness;
    this.angle = angle;
    this.isLongitudinal = isLongitudinal;

    // Calculated properties (initialized during aggregation)
    this.ei = 0;      // Bending stiffness (E·I)
    this.ea = 0;      // Axial stiffness (E·A)
    this.ga = 0;      // Shear stiffness (G·A)
    this.gammaFactor = 0; // Gamma reduction factor
  }
}
