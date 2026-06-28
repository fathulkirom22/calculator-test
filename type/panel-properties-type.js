/**
 * PanelPropertiesType stores the calculated properties of complete CLT panel
 */
export default class PanelPropertiesType {
  constructor(method = 'gamma') {
    this.method = method;
    this.layers = [];             // Array of CLTLayerPropertiesType

    // Aggregate panel properties
    this.eiEffective = 0;         // Effective bending stiffness
    this.eaEffective = 0;         // Effective axial stiffness
    this.gaEffective = 0;         // Effective shear stiffness
    this.neutralAxisDistance = 0; // Distance from top to neutral axis

    // Summary information for reporting
    this.summary = {};
  }
}
