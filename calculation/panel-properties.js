/**
 * Panel Properties Calculator - Production Ready Implementation
 *
 * Supports two analytical methods:
 * - Shear Analogy Method: For 3-9 layers (must be symmetric)
 * - Gamma Method: For 3-5 layers (must be symmetric)
 */

import CLTLayupType from "../type/clt-layup-type.js";
import PanelPropertiesType from "../type/panel-properties-type.js";
import CLTLayerPropertiesType from "../type/clt-layer-properties-type.js";

/**
 * Base class for panel property calculation methods.
 * Defines interface that subclasses must implement.
 */
export class PanelProperties {
  calculate(cltLayup) {
    throw new Error('calculate() must be implemented by subclass');
  }
}

/**
 * ShearAnalogyMethod calculates CLT panel properties using shear analogy.
 * Supports 3-9 layers (must be symmetric).
 *
 * Note: This is a structural placeholder for future extension.
 * Full implementation pending detailed engineering specifications.
 */
export class ShearAnalogyMethod extends PanelProperties {
  calculate(cltLayup) {
    // Placeholder implementation
    // Full shear analogy calculation will be added in future phase
    const result = new PanelPropertiesType('shear-analogy');
    result.summary = {
      method: 'Shear Analogy Method',
      layerCount: cltLayup.getLayers().length,
      totalThickness: cltLayup.getTotalThickness(),
      status: 'implementation pending'
    };
    return result;
  }
}

/**
 * GammaMethod calculates CLT panel properties using gamma reduction factor.
 * Supports 3 or 5 layers (must be symmetric).
 *
 * This method accounts for shear slip between layers using a gamma factor:
 * - γ = 1.0 for 0° layers (full load participation)
 * - γ < 1.0 for 90° layers (reduced participation due to interlayer slip)
 *
 * Calculation orchestration steps:
 * 1. Aggregate layer properties (thickness-weighted stiffness)
 * 2. Calculate neutral axis position (weighted average by elasticity)
 * 3. Calculate gamma reduction factor for each layer
 * 4. Compute effective properties (EI, EA, GA)
 * 5. Format summary for reporting and analysis
 */
export class GammaMethod extends PanelProperties {
  /**
   * Orchestrator method: main entry point for all CLT property calculations
   * @param {CLTLayupType} cltLayup - Complete CLT panel configuration
   * @returns {PanelPropertiesType} Calculated panel properties with summary
   */
  calculate(cltLayup) {
    if (!cltLayup || !(cltLayup instanceof CLTLayupType)) {
      throw new Error('GammaMethod.calculate(): invalid CLTLayup input');
    }

    const result = new PanelPropertiesType('gamma');

    try {
      // Step 1: Aggregate layer properties
      this._aggregatePanelProperties(cltLayup, result);

      // Step 2: Calculate neutral axis position
      const neutralAxis = this._calculateNeutralAxis(cltLayup);
      result.neutralAxisDistance = neutralAxis;

      // Step 3: Calculate effective properties with gamma factors
      this._computeEffectiveProperties(cltLayup, result);

      // Step 4: Generate formatted summary
      result.summary = this.getSummary(cltLayup, result);

      return result;
    } catch (error) {
      throw new Error(`GammaMethod calculation failed: ${error.message}`);
    }
  }

  /**
   * Aggregates stiffness properties for each individual layer
   * Calculates EI, EA, GA based on material properties and layer orientation
   */
  _aggregatePanelProperties(cltLayup, result) {
    const layers = cltLayup.getLayers();
    const beff = cltLayup.getBeff();

    layers.forEach((layer, index) => {
      const isLongitudinal = layer.isLongitudinal();
      const layerProps = new CLTLayerPropertiesType(
        index,
        layer.thickness,
        layer.angle,
        isLongitudinal
      );

      // Select appropriate modulus based on fiber orientation
      // 0° layers use E (parallel), 90° layers use E90 (perpendicular)
      const e = isLongitudinal ? layer.grade.e : layer.grade.e90;
      const g = isLongitudinal ? layer.grade.g : layer.grade.g90;

      // Calculate stiffness values:
      // EI = E * b * h³ / 12  (second moment approach)
      layerProps.ei = (e * beff * Math.pow(layer.thickness, 3)) / 12;

      // EA = E * b * h  (axial stiffness)
      layerProps.ea = e * beff * layer.thickness;

      // GA = G * b * h  (shear stiffness)
      layerProps.ga = g * beff * layer.thickness;

      result.layers.push(layerProps);
    });
  }

  /**
   * Calculates neutral axis position as weighted average
   * Weighted by elasticity (E * thickness) for each layer
   * This is used to compute moment of inertia about the neutral axis
   */
  _calculateNeutralAxis(cltLayup) {
    const layers = cltLayup.getLayers();
    const beff = cltLayup.getBeff();

    let totalThickness = 0;
    let yCoordinate = 0;
    let weightedSum = 0;

    // Iterate from top to bottom, accumulating weighted position
    for (const layer of layers) {
      const isLongitudinal = layer.isLongitudinal();
      const e = isLongitudinal ? layer.grade.e : layer.grade.e90;

      // Position at center of current layer from top surface
      const centerY = yCoordinate + layer.thickness / 2;

      // Weighted contribution: E·thickness·position
      weightedSum += e * layer.thickness * centerY;

      // Total weighted stiffness accumulation
      totalThickness += e * layer.thickness;

      // Advance coordinate to bottom of current layer
      yCoordinate += layer.thickness;
    }

    // Return weighted average position from top surface
    return weightedSum / totalThickness;
  }

  /**
   * Computes effective panel properties with gamma factor reduction
   * Formula for gamma factor accounts for interlayer slip deformation
   *
   * The gamma factor reduces shear stiffness contribution based on:
   * - Layer orientation (0° vs 90°)
   * - Panel length-to-thickness ratio
   * - Material stiffness properties
   */
  _computeEffectiveProperties(cltLayup, result) {
    const layers = cltLayup.getLayers();
    const beff = cltLayup.getBeff();
    const h = cltLayup.getTotalThickness();
    const na = result.neutralAxisDistance;

    // Initialize property sums
    let eiSum = 0;
    let eaSum = 0;
    let gaSum = 0;

    // Process each layer
    let yCoordinate = 0;
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const isLongitudinal = layer.isLongitudinal();
      const e = isLongitudinal ? layer.grade.e : layer.grade.e90;

      // Distance from neutral axis to layer center (for moment calculation)
      const distance = Math.abs((yCoordinate + layer.thickness / 2) - na);

      // Calculate gamma reduction factor for this layer
      const gamma = this._calculateGammaFactor(layer, beff, h, cltLayup.length);

      // Effective EI: sum of local EI plus E·A·distance²
      eiSum += e * beff * Math.pow(layer.thickness, 3) / 12 +
               e * beff * layer.thickness * Math.pow(distance, 2);

      // Effective EA: simple sum of E·A
      eaSum += e * beff * layer.thickness;

      // Effective GA: reduced by gamma factor
      gaSum += layer.grade.g * beff * layer.thickness * gamma;

      yCoordinate += layer.thickness;
    }

    result.eiEffective = eiSum;
    result.eaEffective = eaSum;
    result.gaEffective = gaSum;
  }

  /**
   * Calculates gamma reduction factor for interlayer slip
   *
   * Gamma factor accounts for reduced effectiveness of cross-layers (90°):
   * - 0° layers: γ = 1.0 (carry primary load)
   * - 90° layers: γ < 1.0 (reduced due to slip and misalignment)
   *
   * Formula: γ = 1 / (1 + π²·E·A·h² / (12·G·L²))
   * Where h = thickness, L = span length
   */
  _calculateGammaFactor(layer, beff, panelThickness, panelLength) {
    // For 0° layers (main load-carrying direction)
    if (layer.isLongitudinal()) {
      return 1.0;  // Full participation, no reduction
    } else {
      // For 90° layers, apply gamma reduction based on slip theory
      const e = layer.grade.e;
      const g = layer.grade.g;
      const t = layer.thickness;

      // Alpha parameter for slip deformation
      // Represents ratio of flexural to shear deformation
      const alpha = (Math.PI * Math.PI * e * beff * t * t) /
                    (12 * g * beff * panelLength * panelLength);

      // Gamma reduction factor
      return 1 / (1 + alpha);
    }
  }

  /**
   * Formats comprehensive summary of calculation results
   * Includes layer configuration, effective properties, and layer-wise details
   */
  getSummary(cltLayup, result) {
    const layers = cltLayup.getLayers();
    const totalThickness = cltLayup.getTotalThickness();

    // Build readable layer configuration string
    const config = layers.map((l) => {
      const fiber = l.isLongitudinal() ? '0°' : '90°';
      return `${l.grade.name}(${l.thickness}mm)-${fiber}`;
    }).join(' / ');

    return {
      method: 'Gamma Method',
      layerConfiguration: config,
      layerCount: layers.length,
      totalThickness: totalThickness,
      panelLength: cltLayup.length,
      panelWidth: cltLayup.width,

      // Calculated effective properties
      neutralAxisDistance: parseFloat(result.neutralAxisDistance.toFixed(2)),
      eiEffective: parseFloat(result.eiEffective.toFixed(2)),
      eaEffective: parseFloat(result.eaEffective.toFixed(2)),
      gaEffective: parseFloat(result.gaEffective.toFixed(2)),

      // Layer-by-layer breakdown
      layerDetails: result.layers.map((lp, idx) => ({
        layerIndex: idx + 1,
        thickness: lp.thickness,
        angle: lp.angle,
        ei: parseFloat(lp.ei.toFixed(2)),
        ea: parseFloat(lp.ea.toFixed(2)),
        ga: parseFloat(lp.ga.toFixed(2))
      }))
    };
  }
}
