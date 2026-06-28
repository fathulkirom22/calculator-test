/**
 * CTL Calculator - Main Application Logic with Alpine.js
 *
 * Connects HTML form to calculation engine using Alpine.js reactivity
 * Handles user input, validation, and output display
 */

import {
    GammaMethod,
    ShearAnalogyMethod
} from './calculation/panel-properties.js';
import MaterialGrade from './type/material-grade-type.js';
import CLTLayerType from './type/clt-layer-type.js';
import CLTLayupType from './type/clt-layup-type.js';

// ============================================================================
// MATERIAL GRADE DATA
// ============================================================================

const MATERIAL_GRADES = {
    'MGP10': {
        name: 'MGP10',
        e: 1100,      // N/mm²
        e90: 110,     // N/mm²
        g: 687.5,     // N/mm²
        g90: 62.5     // N/mm²
    },
    'MGP12': {
        name: 'MGP12',
        e: 1100,      // N/mm²
        e90: 110,     // N/mm²
        g: 687.5,     // N/mm²
        g90: 62.5     // N/mm²
    }
};

// ============================================================================
// ALPINE.JS COMPONENT
// ============================================================================

export default function cltCalculator() {
    return {
        // Form data
        form: {
            gradeSelect: '',
            totalLayers: 5,
            thicknessLayer: 35,
            panelLength: 5,
            analyticalMethod: 'shear-analogy',
            beff: 1000
        },

        // Layers array
        layers: [],

        // Results and UI state
        results: null,
        showResults: false,
        alerts: [],

        // ====================================================================
        // INITIALIZATION
        // ====================================================================

        init() {
            this.initializeForm();
        },

        initializeForm() {
            this.form = {
                gradeSelect: '',
                totalLayers: 5,
                thicknessLayer: 35,
                panelLength: 5,
                analyticalMethod: 'shear-analogy',
                beff: 1000
            };
        },

        // ====================================================================
        // LAYER MANAGEMENT
        // ====================================================================

        updateLayerContainer() {
            const grade = this.form.gradeSelect;
            const totalLayers = this.form.totalLayers;

            if (!grade || totalLayers < 3) {
                this.layers = [];
                return;
            }

            const newLayers = [];
            for (let i = 0; i < totalLayers; i++) {
                const angle = i % 2 === 0 ? 0 : 90;
                newLayers.push({
                    index: i,
                    angle,
                    thickness: this.form.thicknessLayer,
                    material: grade
                });
            }
            this.layers = newLayers;
        },

        // ====================================================================
        // VALIDATION
        // ====================================================================

        validateLayerCount(count) {
            const method = this.form.analyticalMethod;

            if (method === 'gamma' && count !== 3 && count !== 5) {
                this.showAlert('Gamma Method supports only 3 or 5 layers', 'warning');
            } else if (method === 'shear-analogy' && (count < 3 || count > 9)) {
                this.showAlert('Shear Analogy Method supports 3-9 layers', 'warning');
            }
        },

        validateMethod() {
            const method = this.form.analyticalMethod;
            const layerCount = this.form.totalLayers;

            if (method === 'gamma' && layerCount > 5) {
                this.form.totalLayers = 5;
                this.updateLayerContainer();
                this.showAlert('Method changed to Gamma. Maximum layers set to 5.', 'info');
            } else if (method === 'shear-analogy' && layerCount > 9) {
                this.form.totalLayers = 9;
                this.updateLayerContainer();
            }
        },

        updateLayerCount() {
            const method = this.form.analyticalMethod;
            const totalLayers = this.form.totalLayers;

            if (method === 'gamma' && totalLayers > 5) {
                this.form.totalLayers = 5;
                this.showAlert('Gamma Method supports only 3 or 5 layers. Set to 5.', 'info');
                this.updateLayerContainer();
            } else if (method === 'shear-analogy' && totalLayers < 3) {
                this.form.totalLayers = 3;
                this.updateLayerContainer();
            }
        },

        validateForm() {
            this.clearAlerts();
            let isValid = true;

            // Check grade
            if (!this.form.gradeSelect) {
                this.showAlert('Please select a material grade', 'danger');
                isValid = false;
            }

            // Check layer count
            const layerCount = this.form.totalLayers;
            const method = this.form.analyticalMethod;

            if (method === 'gamma' && layerCount !== 3 && layerCount !== 5) {
                this.showAlert('Gamma Method requires 3 or 5 layers', 'danger');
                isValid = false;
            } else if (method === 'shear-analogy' && (layerCount < 3 || layerCount > 9)) {
                this.showAlert('Shear Analogy Method requires 3-9 layers', 'danger');
                isValid = false;
            }

            // Check panel dimensions
            if (this.form.panelLength <= 0) {
                this.showAlert('Panel length must be greater than 0', 'danger');
                isValid = false;
            }

            if (this.form.beff <= 0) {
                this.showAlert('Effective width (beff) must be greater than 0', 'danger');
                isValid = false;
            }

            // Check all layers have thickness
            if (this.layers.some(l => !l.thickness || l.thickness <= 0)) {
                this.showAlert('All layers must have positive thickness', 'danger');
                isValid = false;
            }

            return isValid;
        },

        // ====================================================================
        // CALCULATION
        // ====================================================================

        calculateProperties() {
            if (!this.validateForm()) {
                return;
            }

            try {
                // Create material grades
                const grade = this.form.gradeSelect;
                const gradeData = MATERIAL_GRADES[grade];
                const materialGrade = new MaterialGrade(
                    gradeData.name,
                    gradeData.e,
                    gradeData.e90,
                    gradeData.g,
                    gradeData.g90
                );

                // Create layers
                const layersData = this.layers.map(layerData => {
                    const layerGrade = new MaterialGrade(
                        layerData.material,
                        MATERIAL_GRADES[layerData.material].e,
                        MATERIAL_GRADES[layerData.material].e90,
                        MATERIAL_GRADES[layerData.material].g,
                        MATERIAL_GRADES[layerData.material].g90
                    );
                    return new CLTLayerType(
                        layerGrade,
                        layerData.thickness,
                        layerData.angle
                    );
                });

                // Create layup
                const panelLength = this.form.panelLength * 1000; // Convert m to mm
                const beff = this.form.beff;
                const method = this.form.analyticalMethod;

                const cltLayup = new CLTLayupType(layersData, panelLength, beff, method);

                // Calculate
                let result;
                if (method === 'gamma') {
                    const gammaMethod = new GammaMethod();
                    result = gammaMethod.calculate(cltLayup);
                } else {
                    const shearMethod = new ShearAnalogyMethod();
                    result = shearMethod.calculate(cltLayup);
                }

                // Display results
                this.displayResults(result, materialGrade);
                this.showResults = true;
                this.showAlert('Calculation completed successfully', 'success');

            } catch (error) {
                this.showAlert(`Error: ${error.message}`, 'danger');
                console.error(error);
            }
        },

        displayResults(result, materialGrade) {
            this.results = {
                summary: result.summary,
                gradeData: {
                    name: materialGrade.name,
                    e: materialGrade.e,
                    e90: materialGrade.e90,
                    g: materialGrade.g,
                    g90: materialGrade.g90
                }
            };
        },

        // ====================================================================
        // FORM MANAGEMENT
        // ====================================================================

        resetForm() {
            this.form = {
                gradeSelect: '',
                totalLayers: 5,
                thicknessLayer: 35,
                panelLength: 5,
                analyticalMethod: 'shear-analogy',
                beff: 1000
            };
            this.layers = [];
            this.results = null;
            this.showResults = false;
            this.clearAlerts();
        },

        // ====================================================================
        // ALERT MANAGEMENT
        // ====================================================================

        showAlert(message, type = 'info') {
            this.alerts.push({ message, type });

            // Auto-dismiss non-danger alerts after 5 seconds
            if (type !== 'danger') {
                setTimeout(() => {
                    this.alerts = this.alerts.filter(a => a.message !== message);
                }, 5000);
            }
        },

        removeAlert(index) {
            this.alerts.splice(index, 1);
        },

        clearAlerts() {
            this.alerts = [];
        }
    };
}
