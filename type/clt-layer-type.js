/**
 * CLTLayerType represents a single layer in CLT panel.
 * Each layer has a thickness and orientation angle.
 */

import MaterialGrade from './material-grade-type.js';

export default class CLTLayerType {
  constructor(grade, thickness, angle = 0) {
    this.validate(grade, thickness, angle);
    this.grade = grade;           // MaterialGrade instance
    this.thickness = thickness;   // Layer thickness (mm)
    this.angle = angle;           // Fiber orientation angle (0 or 90 degrees)
  }

  validate(grade, thickness, angle) {
    if (!(grade instanceof MaterialGrade)) {
      throw new Error('CLTLayerType: grade must be a MaterialGrade instance');
    }
    if (typeof thickness !== 'number' || thickness <= 0) {
      throw new Error('CLTLayerType: thickness must be a positive number');
    }
    if (![0, 90].includes(angle)) {
      throw new Error('CLTLayerType: angle must be 0 or 90 degrees');
    }
  }

  /**
   * Returns true if layer fibers are parallel to panel length
   */
  isLongitudinal() {
    return this.angle === 0;
  }

  /**
   * Returns true if layer fibers are perpendicular to panel length
   */
  isTransverse() {
    return this.angle === 90;
  }
}
