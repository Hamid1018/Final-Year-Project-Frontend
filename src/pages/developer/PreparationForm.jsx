import React, { useState, useEffect } from "react";
import apiClient from "../../api/apiClient";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

// ============================================================================
// StandardPreparation Component
// ============================================================================
const StandardPreparation = ({
  nicotineWeightMg,
  setNicotineWeightMg,
  nicotineSolutionVolumeMl,
  setNicotineSolutionVolumeMl,
  standardStepCompleted,
  setStandardStepCompleted
}) => {
  return (
    <div className="prep-container">
      <table className="prep-table">
        <thead>
          <tr>
            <th colSpan="5" className="prep-header">
              Standard Preparation
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="col-1">
              Into a <span className="bold-text">50 mL</span> Volumetric Flask accurately weigh
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '60px', margin: '0 5px' }}
                value={nicotineWeightMg}
                onChange={(e) => setNicotineWeightMg(e.target.value)}
              />
              mg (&plusmn; 1mg) of the Nicotine
              <div className="icon flask-icon">&#8697;</div>
            </td>
            <td className="col-2">
              add
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '50px', margin: '0 5px' }}
                value={nicotineSolutionVolumeMl}
                onChange={(e) => setNicotineSolutionVolumeMl(e.target.value)}
              />
              ml of<br />
              Solvent<br />
              solution
            </td>
            <td className="col-3">
              Stir for 30 seconds with a magnetic stirrer.
              <div className="icon">&#8635;</div>
            </td>
            <td className="col-4">
              Complete to volume with the Solvent solution and shake it
              <div className="icon">&#8635;</div>
            </td>
            <td
              className="col-5"
              onClick={() => setStandardStepCompleted(!standardStepCompleted)}
              style={{ cursor: 'pointer', userSelect: 'none' }}
            >
              <div className="step-completed-cell">
                <span className="vertical-text">
                  {standardStepCompleted ? '☑' : '☐'} Step completed
                </span>
              </div>
            </td>
          </tr>
          <tr>
            <td colSpan="5" className="prep-footer">
              using a syringe and filter to an HPLC vial.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// ============================================================================
// NicotineForm Component
// ============================================================================
const NicotineForm = ({
  nicotineStandardARef,
  setNicotineStandardARef,
  nicotineStandardBRef,
  setNicotineStandardBRef,
  nicotineStandardPreparationDate,
  setNicotineStandardPreparationDate,
  nicotineStandardExpiryDate,
  setNicotineStandardExpiryDate,
  signature,
  setSignature
}) => {
  const invisibleInputStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'text',
    zIndex: 10,
  };

  const dottedInputStyle = {
    border: 'none',
    borderBottom: '2px dotted #000',
    background: 'transparent',
    outline: 'none',
    fontSize: '15px',
    fontFamily: 'inherit',
    color: '#000',
    width: '100%',
    textAlign: 'center'
  };

  return (
    <div className="nicotine-container">
      <h3 className="section-title">6.7.7. Nicotine Standard Solutions:</h3>
      <table className="nicotine-table">
        <tbody>
          <tr>
            <td className="std-cell">
              <div className="std-bold">Nicotine Standard A</div>
              <div className="ref-label">QC Unique Reference number</div>
              <div className="ref-group">
                <span>DZRT</span>
                <input
                  type="text"
                  maxLength={5}
                  className="ref-input"
                  style={{ ...dottedInputStyle, width: '120px' }}
                  value={(nicotineStandardARef || '').substring(0, 5)}
                  onChange={(e) => setNicotineStandardARef(e.target.value.toUpperCase())}
                />
                <span>- 6.7 - 8A</span>
              </div>
            </td>
            <td rowSpan="2" className="date-label-cell">
              <div className="date-label-flex">
                <div>Date of<br />Preparation:</div>
                <div>Date of Expiry:</div>
              </div>
            </td>
            <td rowSpan="2" className="date-grid-cell">
              <div className="date-grid-wrapper">
                <div className="date-grid">
                  <input
                    type="date"
                    value={nicotineStandardPreparationDate}
                    onChange={(e) => setNicotineStandardPreparationDate(e.target.value)}
                    style={{ ...dottedInputStyle, width: '100%', marginBottom: '8px' }}
                  />
                  <input
                    type="date"
                    value={nicotineStandardExpiryDate}
                    onChange={(e) => setNicotineStandardExpiryDate(e.target.value)}
                    style={{ ...dottedInputStyle, width: '100%' }}
                  />
                </div>
              </div>
            </td>
            <td rowSpan="2" className="signature-cell">
              <div className="sig-text">Signature:</div>
              <input
                type="text"
                className="sig-line"
                style={dottedInputStyle}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
              />
            </td>
          </tr>
          <tr>
            <td className="std-cell">
              <div className="std-bold">Nicotine Standard B</div>
              <div className="ref-label">QC Unique Reference number</div>
              <div className="ref-group">
                <span>DZRT</span>
                <input
                  type="text"
                  maxLength={5}
                  className="ref-input"
                  style={{ ...dottedInputStyle, width: '120px' }}
                  value={(nicotineStandardBRef || '').substring(0, 5)}
                  onChange={(e) => setNicotineStandardBRef(e.target.value.toUpperCase())}
                />
                <span>- 6.7 - 8B</span>
              </div>
            </td>
          </tr>
          <tr>
            <td colSpan="4" className="validity-row">
              This Preparation is valid for 2 Days at ambient conditions
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// ============================================================================
// MobilePhaseAReport Component (Solvent Solution)
// ============================================================================
const MobilePhaseAReport = ({
  solventQcReference,
  setSolventQcReference,
  solventPreparationDate,
  setSolventPreparationDate,
  solventExpiryDate,
  setSolventExpiryDate,
  solventWaterMl,
  setSolventWaterMl,
  solventMethanolMl,
  setSolventMethanolMl,
  solventVolumePrepared,
  setSolventVolumePrepared,
  signature,
  setSignature,
  // Nicotine fields
  nicotineStandardARef,
  setNicotineStandardARef,
  nicotineStandardBRef,
  setNicotineStandardBRef,
  nicotineStandardPreparationDate,
  setNicotineStandardPreparationDate,
  nicotineStandardExpiryDate,
  setNicotineStandardExpiryDate,
  // Standard preparation fields
  nicotineWeightMg,
  setNicotineWeightMg,
  nicotineSolutionVolumeMl,
  setNicotineSolutionVolumeMl,
  standardStepCompleted,
  setStandardStepCompleted
}) => {
  const invisibleInputStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'text',
    zIndex: 10,
  };

  const dottedInputStyle = {
    border: 'none',
    borderBottom: '2px dotted #000',
    background: 'transparent',
    outline: 'none',
    fontSize: '15px',
    fontFamily: 'inherit',
    color: '#000',
  };

  return (
    <div className='report-container'>
      <div className="solvent-container">
        <h3 className="section-title">
          6.7.6. Preparation of Solvent solution:
        </h3>
        <table className="form-table">
          <tbody>
            <tr>
              <td className="col-ref">
                <div className="label-text mb-1">QC Unique Reference number</div>
                <div className="ref-input-group">
                  <span>DZRT-</span>
                  <input
                    type="text"
                    maxLength={5}
                    className="ref-input"
                    style={{ ...dottedInputStyle, width: '120px' }}
                    value={(solventQcReference || '').substring(0, 5)}
                    onChange={(e) => setSolventQcReference(e.target.value.toUpperCase())}
                  />
                  <span>- 6.7 - 7</span>
                </div>
              </td>
              <td className="col-date-labels">
                <div>Date of<br />Preparation:</div>
                <div className="mt-2">Date of Expiry:</div>
              </td>
              <td className="col-date-grid">
                <div className="date-grid-wrapper">
                  <input
                    type="date"
                    value={solventPreparationDate}
                    onChange={(e) => setSolventPreparationDate(e.target.value)}
                    style={{ ...dottedInputStyle, width: '100%', marginBottom: '8px' }}
                  />
                  <input
                    type="date"
                    value={solventExpiryDate}
                    onChange={(e) => setSolventExpiryDate(e.target.value)}
                    style={{ ...dottedInputStyle, width: '100%' }}
                  />
                </div>
              </td>
              <td className="col-signature">
                <div className="signature-text">Signature:</div>
                <input
                  type="text"
                  style={{ ...dottedInputStyle, width: '100%', textAlign: 'center' }}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td colSpan="4" className="validity-row">
                This Preparation is valid for 28 Days
              </td>
            </tr>
            <tr>
              <td colSpan="4" className="volume-row">
                <span className="bold-text">Volume Prepared:</span>
                <input
                  type="text"
                  style={{ ...dottedInputStyle, width: '250px', marginLeft: '10px' }}
                  value={solventVolumePrepared}
                  onChange={(e) => setSolventVolumePrepared(e.target.value)}
                  placeholder="e.g. 1000 ml"
                />
              </td>
            </tr>
            <tr>
              <td colSpan="4" className="mixing-row">
                In a Suitable Container, mix (
                <input
                  type="number"
                  step="0.1"
                  className="invisible-input"
                  style={{ width: '50px', margin: '0 5px' }}
                  value={solventWaterMl}
                  onChange={(e) => setSolventWaterMl(e.target.value)}
                />
                ml water and
                <input
                  type="number"
                  step="0.1"
                  className="invisible-input"
                  style={{ width: '50px', margin: '0 5px' }}
                  value={solventMethanolMl}
                  onChange={(e) => setSolventMethanolMl(e.target.value)}
                />
                ml methanol)
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <NicotineForm
        nicotineStandardARef={nicotineStandardARef}
        setNicotineStandardARef={setNicotineStandardARef}
        nicotineStandardBRef={nicotineStandardBRef}
        setNicotineStandardBRef={setNicotineStandardBRef}
        nicotineStandardPreparationDate={nicotineStandardPreparationDate}
        setNicotineStandardPreparationDate={setNicotineStandardPreparationDate}
        nicotineStandardExpiryDate={nicotineStandardExpiryDate}
        setNicotineStandardExpiryDate={setNicotineStandardExpiryDate}
        signature={signature}
        setSignature={setSignature}
      />
      <StandardPreparation
        nicotineWeightMg={nicotineWeightMg}
        setNicotineWeightMg={setNicotineWeightMg}
        nicotineSolutionVolumeMl={nicotineSolutionVolumeMl}
        setNicotineSolutionVolumeMl={setNicotineSolutionVolumeMl}
        standardStepCompleted={standardStepCompleted}
        setStandardStepCompleted={setStandardStepCompleted}
      />
      <div className="form-footer">
        <div className="footer-confidential">
          PILIMS Confidential – For Internal Use Only
        </div>
        <div className="footer-page">
          Page <strong>10</strong> of <strong>11</strong>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// FormReport Component (Mobile Phase A & B)
// ============================================================================
const FormReport = ({
  // Phase A
  phaseAQcReference,
  setPhaseAQcReference,
  phaseAPreparationDate,
  setPhaseAPreparationDate,
  phaseAExpiryDate,
  setPhaseAExpiryDate,
  phaseAVolumePrepared,
  setPhaseAVolumePrepared,
  phaseAAmmoniumAcetateG,
  setPhaseAAmmoniumAcetateG,
  phaseAMethanolMl,
  setPhaseAMethanolMl,
  phaseAPHValue,
  setPhaseAPHValue,
  phaseAFilterType,
  setPhaseAFilterType,
  phaseAStep1Completed,
  setPhaseAStep1Completed,
  phaseAStep2Completed,
  setPhaseAStep2Completed,
  // Phase B
  phaseBQcReference,
  setPhaseBQcReference,
  phaseBPreparationDate,
  setPhaseBPreparationDate,
  phaseBExpiryDate,
  setPhaseBExpiryDate,
  phaseBVolumePrepared,
  setPhaseBVolumePrepared,
  phaseBAmmoniumAcetateG,
  setPhaseBAmmoniumAcetateG,
  phaseBWaterMl,
  setPhaseBWaterMl,
  phaseBPHValue,
  setPhaseBPHValue,
  phaseBFilterType,
  setPhaseBFilterType,
  phaseBStep1Completed,
  setPhaseBStep1Completed,
  phaseBStep2Completed,
  setPhaseBStep2Completed,
}) => {
  const [phaseASignature, setPhaseASignature] = useState('');
  const [phaseBSignature, setPhaseBSignature] = useState('');

  const invisibleInputStyle = {
    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
    opacity: 0, cursor: 'text', zIndex: 10
  };

  const dottedInputStyle = {
    border: 'none', borderBottom: '2px dotted #000', background: 'transparent',
    outline: 'none', fontSize: '15px', fontFamily: 'inherit', textAlign: 'center'
  };

  const QCHeader = ({ title, qcReference, setQcReference, preparationDate, setPreparationDate, expiryDate, setExpiryDate, signature, setSignature }) => (
    <div className="qc-container">
      <h2 className="qc-title">{title}</h2>
      <div className="qc-table">
        <div className="qc-top-row">
          <div className="qc-section section-ref">
            <p className="label-text">QC Unique Reference number</p>
            <div className="ref-input-group">
              <span className="bold-text">DZRT-</span>
              <input
                type="text"
                maxLength={5}
                className="ref-input"
                style={{ ...dottedInputStyle, width: '120px' }}
                value={(qcReference || '').substring(0, 5)}
                onChange={(e) => setQcReference(e.target.value.toUpperCase())}
              />
              <span className="bold-text">- 6.7 - 1</span>
            </div>
          </div>
          <div className="qc-section section-dates">
            <div className="date-labels">
              <span>Date of Preparation:</span>
              <span>Date of Expiry:</span>
            </div>
            <div className="date-grids">
              <input
                type="date"
                style={{ ...dottedInputStyle, width: '100%', marginBottom: '8px' }}
                value={preparationDate}
                onChange={(e) => setPreparationDate(e.target.value)}
              />
              <input
                type="date"
                style={{ ...dottedInputStyle, width: '100%' }}
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
          <div className="qc-section section-sig">
            <p className="label-text">Signature:</p>
            <input
              type="text" style={{ ...dottedInputStyle, width: '120px' }}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
            />
          </div>
        </div>
        <div className="qc-footer">This Preparation is valid for 14 Days</div>
      </div>
    </div>
  );

  return (
    <div className="report-container">
      <QCHeader
        title="6.7.1. Preparation of Mobile Phase A:"
        qcReference={phaseAQcReference}
        setQcReference={setPhaseAQcReference}
        preparationDate={phaseAPreparationDate}
        setPreparationDate={setPhaseAPreparationDate}
        expiryDate={phaseAExpiryDate}
        setExpiryDate={setPhaseAExpiryDate}
        signature={phaseASignature}
        setSignature={setPhaseASignature}
      />
      <div className="form-page-container">
        <div className="lab-form-grid">
          <div className="grid-cell row1-volume">
            <label className="bold-text">Volume Prepared: (</label>
            <input
              type="text"
              value={phaseAVolumePrepared}
              onChange={(e) => setPhaseAVolumePrepared(e.target.value)}
              className="invisible-input vol-input"
              style={{ width: '80px' }}
            />
            <span className="bold-text">)</span>
          </div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell"></div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell">
            <div className="text-inner">
              Into a Volumetric Flask, every 1000 mL accurately weighs
              <input
                type="number"
                step="0.01"
                className="invisible-input"
                style={{ width: '50px', margin: '0 5px' }}
                value={phaseAAmmoniumAcetateG}
                onChange={(e) => setPhaseAAmmoniumAcetateG(e.target.value)}
              />
              g ammonium acetate.
            </div>
          </div>
          <div className="grid-cell cell-v-center step-text-cell">
            <div className="text-inner">
              Add
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '50px', margin: '0 5px' }}
                value={phaseAMethanolMl}
                onChange={(e) => setPhaseAMethanolMl(e.target.value)}
              />
              ml methanol and mix until dissolved and complete the volume.
            </div>
          </div>
          <div className="grid-cell full-width-cell checkbox-cell" onClick={() => setPhaseAStep1Completed(!phaseAStep1Completed)}>
            <div className="checkbox-wrap" style={{ cursor: 'pointer', userSelect: 'none' }}>
              <span className="step-label">{phaseAStep1Completed ? '☑' : '☐'} Step Completed</span>
            </div>
          </div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell"></div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell">
            <div className="text-inner">
              Adjust to
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '40px', margin: '0 5px' }}
                value={phaseAPHValue}
                onChange={(e) => setPhaseAPHValue(e.target.value)}
              />
              pH (&plusmn;0.1) with ammonium hydroxide. Filter type:
              <input
                type="text"
                className="invisible-input"
                style={{ width: '60px', margin: '0 5px' }}
                value={phaseAFilterType}
                onChange={(e) => setPhaseAFilterType(e.target.value)}
              />
            </div>
          </div>
          <div className="grid-cell cell-v-center step-text-cell">
            <div className="text-inner">Filter solution through a vacuum pump with a 0.45&micro; pore filter.</div>
          </div>
          <div className="grid-cell full-width-cell checkbox-cell border-bottom-none" onClick={() => setPhaseAStep2Completed(!phaseAStep2Completed)}>
            <div className="checkbox-wrap" style={{ cursor: 'pointer', userSelect: 'none' }}>
              <span className="step-label">{phaseAStep2Completed ? '☑' : '☐'} Step Completed</span>
            </div>
          </div>
        </div>
      </div>
      <QCHeader
        title="6.7.2. Preparation of Mobile Phase B:"
        qcReference={phaseBQcReference}
        setQcReference={setPhaseBQcReference}
        preparationDate={phaseBPreparationDate}
        setPreparationDate={setPhaseBPreparationDate}
        expiryDate={phaseBExpiryDate}
        setExpiryDate={setPhaseBExpiryDate}
        signature={phaseBSignature}
        setSignature={setPhaseBSignature}
      />
      <div className="form-page-container">
        <div className="lab-form-grid">
          <div className="grid-cell row1-volume">
            <label className="bold-text">Volume Prepared: (</label>
            <input
              type="text"
              value={phaseBVolumePrepared}
              onChange={(e) => setPhaseBVolumePrepared(e.target.value)}
              className="invisible-input vol-input"
              style={{ width: '80px' }}
            />
            <span className="bold-text">)</span>
          </div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell"></div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell">
            <div className="text-inner">
              Into a Volumetric Flask, every 1000 mL accurately weighs
              <input
                type="number"
                step="0.01"
                className="invisible-input"
                style={{ width: '50px', margin: '0 5px' }}
                value={phaseBAmmoniumAcetateG}
                onChange={(e) => setPhaseBAmmoniumAcetateG(e.target.value)}
              />
              g ammonium acetate.
            </div>
          </div>
          <div className="grid-cell cell-v-center step-text-cell">
            <div className="text-inner">
              Add
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '50px', margin: '0 5px' }}
                value={phaseBWaterMl}
                onChange={(e) => setPhaseBWaterMl(e.target.value)}
              />
              ml water and mix until dissolved and complete the volume.
            </div>
          </div>
          <div className="grid-cell full-width-cell checkbox-cell" onClick={() => setPhaseBStep1Completed(!phaseBStep1Completed)}>
            <div className="checkbox-wrap" style={{ cursor: 'pointer', userSelect: 'none' }}>
              <span className="step-label">{phaseBStep1Completed ? '☑' : '☐'} Step Completed</span>
            </div>
          </div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell"></div>
          <div className="grid-cell cell-border-right cell-v-center step-text-cell">
            <div className="text-inner">
              Adjust to
              <input
                type="number"
                step="0.1"
                className="invisible-input"
                style={{ width: '40px', margin: '0 5px' }}
                value={phaseBPHValue}
                onChange={(e) => setPhaseBPHValue(e.target.value)}
              />
              pH (&plusmn;0.1) with ammonium hydroxide. Filter type:
              <input
                type="text"
                className="invisible-input"
                style={{ width: '60px', margin: '0 5px' }}
                value={phaseBFilterType}
                onChange={(e) => setPhaseBFilterType(e.target.value)}
              />
            </div>
          </div>
          <div className="grid-cell cell-v-center step-text-cell">
            <div className="text-inner">Filter solution through a vacuum pump with a 0.45&micro; pore filter.</div>
          </div>
          <div className="grid-cell full-width-cell checkbox-cell border-bottom-none" onClick={() => setPhaseBStep2Completed(!phaseBStep2Completed)}>
            <div className="checkbox-wrap" style={{ cursor: 'pointer', userSelect: 'none' }}>
              <span className="step-label">{phaseBStep2Completed ? '☑' : '☐'} Step Completed</span>
            </div>
          </div>
        </div>
      </div>
      <div className="form-footer">
        <div className="footer-confidential">PILIMS Confidential – For Internal Use Only</div>
        <div className="footer-page">Page <strong>8</strong> of <strong>11</strong></div>
      </div>
    </div>
  );
};

// ============================================================================
// ChromatographyReport Component
// ============================================================================
const ChromatographyReport = ({
  // Phase C
  phaseCTetrahydrofuranMl,
  setPhaseCTetrahydrofuranMl,
  phaseCDegasMinutes,
  setPhaseCDegasMinutes,
  // Gradient Table
  gradientInitialA, setGradientInitialA,
  gradientInitialB, setGradientInitialB,
  gradientInitialC, setGradientInitialC,
  gradient05A, setGradient05A,
  gradient05B, setGradient05B,
  gradient05C, setGradient05C,
  gradient15A, setGradient15A,
  gradient15B, setGradient15B,
  gradient15C, setGradient15C,
  gradient8A, setGradient8A,
  gradient8B, setGradient8B,
  gradient8C, setGradient8C,
  gradient9A, setGradient9A,
  gradient9B, setGradient9B,
  gradient9C, setGradient9C,
  gradient10A, setGradient10A,
  gradient10B, setGradient10B,
  gradient10C, setGradient10C,
  // Conditions
  flowRateMlMin,
  setFlowRateMlMin,
  injectionVolumeUl,
  setInjectionVolumeUl,
  runTimeMinutes,
  setRunTimeMinutes,
  standardPrecision,
  setStandardPrecision,
  stdCheck,
  setStdCheck,
}) => {
  const inputStyle = {
    border: 'none',
    borderBottom: '1px solid #000',
    background: 'transparent',
    outline: 'none',
    textAlign: 'center',
    fontSize: '14px',
    fontFamily: 'inherit',
    color: '#000',
    width: '50px'
  };

  return (
    <div className="report-container">
      <div className="section">
        <h3 className="section-title">6.7.3. Preparation of Mobile Phase C:</h3>
        <p className="section-content">
          Tetrahydrofuran (for "peak polish") degas
          <input
            type="number"
            step="1"
            className="invisible-input"
            style={{ width: '40px', margin: '0 5px' }}
            value={phaseCDegasMinutes}
            onChange={(e) => setPhaseCDegasMinutes(e.target.value)}
          />
          min (
          <input
            type="number"
            step="0.1"
            className="invisible-input"
            style={{ width: '50px', margin: '0 5px' }}
            value={phaseCTetrahydrofuranMl}
            onChange={(e) => setPhaseCTetrahydrofuranMl(e.target.value)}
          />
          ml)
        </p>
      </div>
      <div className="section">
        <h3 className="section-title">6.7.4. Gradient Time Table:</h3>
        <table className="report-table gradient-table">
          <thead>
            <tr>
              <th>S</th>
              <th>Time (min)</th>
              <th>mobile phase A (%)</th>
              <th>mobile phase B (%)</th>
              <th>mobile phase C (%)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>Initial</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradientInitialA} onChange={(e) => setGradientInitialA(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradientInitialB} onChange={(e) => setGradientInitialB(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradientInitialC} onChange={(e) => setGradientInitialC(e.target.value)} /></td>
            </tr>
            <tr>
              <td>2</td>
              <td>0,5</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient05A} onChange={(e) => setGradient05A(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient05B} onChange={(e) => setGradient05B(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient05C} onChange={(e) => setGradient05C(e.target.value)} /></td>
            </tr>
            <tr>
              <td>3</td>
              <td>1,5</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient15A} onChange={(e) => setGradient15A(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient15B} onChange={(e) => setGradient15B(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient15C} onChange={(e) => setGradient15C(e.target.value)} /></td>
            </tr>
            <tr>
              <td>4</td>
              <td>8,0</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient8A} onChange={(e) => setGradient8A(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient8B} onChange={(e) => setGradient8B(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient8C} onChange={(e) => setGradient8C(e.target.value)} /></td>
            </tr>
            <tr>
              <td>5</td>
              <td>9,0</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient9A} onChange={(e) => setGradient9A(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient9B} onChange={(e) => setGradient9B(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient9C} onChange={(e) => setGradient9C(e.target.value)} /></td>
            </tr>
            <tr>
              <td>6</td>
              <td>10</td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient10A} onChange={(e) => setGradient10A(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient10B} onChange={(e) => setGradient10B(e.target.value)} /></td>
              <td><input type="number" step="0.1" style={inputStyle} value={gradient10C} onChange={(e) => setGradient10C(e.target.value)} /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="section">
        <h3 className="section-title">6.7.5. Chromatographic conditions:</h3>
        <table className="report-table conditions-table">
          <tbody>
            <tr>
              <td className="w-30">Flow rate</td>
              <td colSpan="2">
                <input
                  type="text"
                  className="invisible-input"
                  style={{ width: '60px', marginRight: '5px' }}
                  value={flowRateMlMin}
                  onChange={(e) => setFlowRateMlMin(e.target.value)}
                />
                mL/minute
              </td>
            </tr>
            <tr>
              <td>Injection volume</td>
              <td colSpan="2">
                <input
                  type="text"
                  className="invisible-input"
                  style={{ width: '40px', marginRight: '5px' }}
                  value={injectionVolumeUl}
                  onChange={(e) => setInjectionVolumeUl(e.target.value)}
                />
                &micro;l
              </td>
            </tr>
            <tr>
              <td>Run Time</td>
              <td colSpan="2">
                <input
                  type="text"
                  className="invisible-input"
                  style={{ width: '50px', marginRight: '5px' }}
                  value={runTimeMinutes}
                  onChange={(e) => setRunTimeMinutes(e.target.value)}
                />
                minutes
              </td>
            </tr>
            <tr className="centered-row">
              <td colSpan="3">System Suitability Check:</td>
            </tr>
            <tr>
              <td>Standard Precision (n=5)</td>
              <td>
                <input
                  type="text"
                  className="invisible-input"
                  style={{ width: '60px', marginRight: '5px' }}
                  value={standardPrecision}
                  onChange={(e) => setStandardPrecision(e.target.value)}
                />
                %
              </td>
              <td>
                <select
                  className="invisible-input"
                  style={{ width: '80px' }}
                  value={stdCheck}
                  onChange={(e) => setStdCheck(e.target.value)}
                >
                  <option value="">Select</option>
                  <option value="Pass">Pass</option>
                  <option value="Fail">Fail</option>
                </select>
              </td>
            </tr>
            <tr>
              <td>NMT 2.0%</td>
              <td colSpan="2">NMT 2.0%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="form-footer">
        <div className="footer-confidential">
          PILIMS Confidential – For Internal Use Only
        </div>
        <div className="footer-page">
          Page <strong>9</strong> of <strong>11</strong>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ChecklistForm Component
// ============================================================================
const ChecklistForm = ({
  systemWashedWithBuffers,
  setSystemWashedWithBuffers,
  systemFlushedWithWater,
  setSystemFlushedWithWater,
  injectorCycles,
  setInjectorCycles,
  testNotesCompleted,
  setTestNotesCompleted,
  applicableResultsPresent,
  setApplicableResultsPresent,
  hplcReportAttached,
  setHplcReportAttached,
  allChemicalUsed,
  setAllChemicalUsed,
  comments,
  setComments,
  reviewedBy,
  setReviewedBy,
  reviewedDate,
  setReviewedDate,
  approvedBy,
  setApprovedBy,
  approvedDate,
  setApprovedDate,
}) => {
  const inputStyle = {
    border: 'none',
    borderBottom: '2px dotted #000',
    background: 'transparent',
    outline: 'none',
    textAlign: 'center',
    fontSize: '15px',
    fontFamily: 'inherit',
    color: '#000'
  };

  const checklistItems = [
    { label: "Did you wash the system with buffers and then wash the column with acetonitrile?", value: systemWashedWithBuffers, setter: setSystemWashedWithBuffers },
    { label: "Did you replace the mobile phase with 100% water and flush the system for 10 minutes at 3 mL/min using the Wet Prime procedure?", value: systemFlushedWithWater, setter: setSystemFlushedWithWater },
    { label: "Did you perform three injector cycles using the purge injector procedure to ensure the sample loop is clean?", value: injectorCycles, setter: setInjectorCycles },
    { label: "Test notes completed?", value: testNotesCompleted, setter: setTestNotesCompleted },
    { label: "All applicable results present?", value: applicableResultsPresent, setter: setApplicableResultsPresent },
    { label: "HPLC Report Attached?", value: hplcReportAttached, setter: setHplcReportAttached },
    { label: "All chemicals used within the validity date?", value: allChemicalUsed, setter: setAllChemicalUsed },
  ];

  return (
    <div className="checklist-container">
      <ol className="checklist">
        {checklistItems.map((item, index) => (
          <li key={index} className="checklist-item">
            <span
              className="question-text"
              onClick={() => item.setter(!item.value)}
              style={{ cursor: 'pointer', userSelect: 'none' }}
            >
              {item.label}
            </span>
            <span className="checkbox-group">
              <span
                className="checkbox-icon"
                onClick={() => item.setter(true)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                {item.value ? '☑' : '☐'}
              </span>
              <span
                className="checkbox-label"
                onClick={() => item.setter(true)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                Yes
              </span>
              <span
                className="checkbox-icon"
                onClick={() => item.setter(false)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                {!item.value ? '☑' : '☐'}
              </span>
              <span
                className="checkbox-label"
                onClick={() => item.setter(false)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                No
              </span>
            </span>
          </li>
        ))}
      </ol>
      <div className="comments-section">
        <div className="comments-label">Comments:</div>
        <textarea
          className="comments-textarea"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Enter comments here..."
        ></textarea>
      </div>
      <div className="signatures-section">
        <div className="signature-row">
          <span className="bold-label">Reviewed by</span>
          <input
            type="text"
            className="dotted-line dotted-long"
            style={inputStyle}
            value={reviewedBy}
            onChange={(e) => setReviewedBy(e.target.value)}
          />
          <span className="bold-label">Date/sign</span>
          <input
            type="date"
            className="dotted-line dotted-short"
            style={{ ...inputStyle, width: '120px' }}
            value={reviewedDate}
            onChange={(e) => setReviewedDate(e.target.value)}
          />
        </div>
        <div className="signature-row mt-4">
          <span className="bold-label">Approved by</span>
          <input
            type="text"
            className="dotted-line dotted-long"
            style={inputStyle}
            value={approvedBy}
            onChange={(e) => setApprovedBy(e.target.value)}
          />
          <span className="bold-label">Date/sign</span>
          <input
            type="date"
            className="dotted-line dotted-short"
            style={{ ...inputStyle, width: '120px' }}
            value={approvedDate}
            onChange={(e) => setApprovedDate(e.target.value)}
          />
        </div>
      </div>
      <div className="form-footer">
        <div className="footer-confidential">
          PILIMS Confidential – For Internal Use Only
        </div>
        <div className="footer-page">
          Page <strong>11</strong> of <strong>11</strong>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// AssaySampleForm Component
// ============================================================================
const AssaySampleForm = ({
  blendWeightMg,
  setBlendWeightMg,
  solventAddedMl,
  setSolventAddedMl,
  pouchUsed,
  setPouchUsed,
  sampleStepCompleted,
  setSampleStepCompleted,
  // Checklist props
  systemWashedWithBuffers,
  setSystemWashedWithBuffers,
  systemFlushedWithWater,
  setSystemFlushedWithWater,
  injectorCycles,
  setInjectorCycles,
  testNotesCompleted,
  setTestNotesCompleted,
  applicableResultsPresent,
  setApplicableResultsPresent,
  hplcReportAttached,
  setHplcReportAttached,
  allChemicalUsed,
  setAllChemicalUsed,
  comments,
  setComments,
  reviewedBy,
  setReviewedBy,
  reviewedDate,
  setReviewedDate,
  approvedBy,
  setApprovedBy,
  approvedDate,
  setApprovedDate,
}) => {
  return (
    <div className='report-container'>
      <div className="assay-container">
        <h3 className="section-title">
          6.7.8. Preparation of Assay Sample Solutions:
        </h3>
        <table className="assay-table">
          <tbody>
            <tr>
              <td className="col-type">
                <div className="flex-center">
                  <span className="bold-text">Blend</span>
                </div>
              </td>
              <td className="col-instruction">
                Into a plastic centrifugal tube. Transfer the weight of
                <input
                  type="number"
                  step="1"
                  className="invisible-input"
                  style={{ width: '60px', margin: '0 5px' }}
                  value={blendWeightMg}
                  onChange={(e) => setBlendWeightMg(e.target.value)}
                />
                mg of the blend
              </td>
              <td rowSpan="2" className="col-solvent">
                add
                <input
                  type="number"
                  step="0.1"
                  className="invisible-input"
                  style={{ width: '50px', margin: '0 5px' }}
                  value={solventAddedMl}
                  onChange={(e) => setSolventAddedMl(e.target.value)}
                />
                ml of<br />
                Solvent<br />
                solution
                <div className="icon">&#8635;</div>
              </td>
              <td rowSpan="2" className="col-shake">
                <div className="icon warning-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                </div>
                Shake<br />
                heavily for<br />
                30 seconds.
              </td>
              <td rowSpan="2" className="col-filter">
                Let separate,<br />
                and filtrate by<br />
                using a syringe<br />
                and filter to an<br />
                HPLC
              </td>
            </tr>
            <tr>
              <td className="col-type">
                <div className="flex-center">
                  <span className="bold-text">Pouch</span>
                </div>
              </td>
              <td className="col-instruction">
                <input
                  type="number"
                  step="1"
                  className="invisible-input"
                  style={{ width: '40px', margin: '0 5px' }}
                  value={pouchUsed}
                  onChange={(e) => setPouchUsed(e.target.value)}
                />
                pouch transferred into a 50ml plastic centrifugal tube
              </td>
            </tr>
            <tr>
              <td colSpan="5" className="step-completed-row">
                <div
                  className="flex-center"
                  onClick={() => setSampleStepCompleted(!sampleStepCompleted)}
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  <span style={{ fontSize: '18px', marginRight: '6px' }}>
                    {sampleStepCompleted ? '☑' : '☐'}
                  </span>
                  <span className="bold-text">Step completed</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ChecklistForm
        systemWashedWithBuffers={systemWashedWithBuffers}
        setSystemWashedWithBuffers={setSystemWashedWithBuffers}
        systemFlushedWithWater={systemFlushedWithWater}
        setSystemFlushedWithWater={setSystemFlushedWithWater}
        injectorCycles={injectorCycles}
        setInjectorCycles={setInjectorCycles}
        testNotesCompleted={testNotesCompleted}
        setTestNotesCompleted={setTestNotesCompleted}
        applicableResultsPresent={applicableResultsPresent}
        setApplicableResultsPresent={setApplicableResultsPresent}
        hplcReportAttached={hplcReportAttached}
        setHplcReportAttached={setHplcReportAttached}
        allChemicalUsed={allChemicalUsed}
        setAllChemicalUsed={setAllChemicalUsed}
        comments={comments}
        setComments={setComments}
        reviewedBy={reviewedBy}
        setReviewedBy={setReviewedBy}
        reviewedDate={reviewedDate}
        setReviewedDate={setReviewedDate}
        approvedBy={approvedBy}
        setApprovedBy={setApprovedBy}
        approvedDate={approvedDate}
        setApprovedDate={setApprovedDate}
      />
    </div>
  );
};

// ============================================================================
// Main PreparationForm Component
// ============================================================================
const PreparationForm = () => {
  const { id: routeId } = useParams();
  // Phase A State
  const [phaseAQcReference, setPhaseAQcReference] = useState('');
  const [phaseAPreparationDate, setPhaseAPreparationDate] = useState('');
  const [phaseAExpiryDate, setPhaseAExpiryDate] = useState('');
  const [phaseAVolumePrepared, setPhaseAVolumePrepared] = useState('');
  const [phaseAAmmoniumAcetateG, setPhaseAAmmoniumAcetateG] = useState('');
  const [phaseAMethanolMl, setPhaseAMethanolMl] = useState('');
  const [phaseAPHValue, setPhaseAPHValue] = useState('');
  const [phaseAFilterType, setPhaseAFilterType] = useState('');
  const [phaseAStep1Completed, setPhaseAStep1Completed] = useState(false);
  const [phaseAStep2Completed, setPhaseAStep2Completed] = useState(false);

  // Phase B State
  const [phaseBQcReference, setPhaseBQcReference] = useState('');
  const [phaseBPreparationDate, setPhaseBPreparationDate] = useState('');
  const [phaseBExpiryDate, setPhaseBExpiryDate] = useState('');
  const [phaseBVolumePrepared, setPhaseBVolumePrepared] = useState('');
  const [phaseBAmmoniumAcetateG, setPhaseBAmmoniumAcetateG] = useState('');
  const [phaseBWaterMl, setPhaseBWaterMl] = useState('');
  const [phaseBPHValue, setPhaseBPHValue] = useState('');
  const [phaseBFilterType, setPhaseBFilterType] = useState('');
  const [phaseBStep1Completed, setPhaseBStep1Completed] = useState(false);
  const [phaseBStep2Completed, setPhaseBStep2Completed] = useState(false);

  // Phase C State
  const [phaseCTetrahydrofuranMl, setPhaseCTetrahydrofuranMl] = useState('');
  const [phaseCDegasMinutes, setPhaseCDegasMinutes] = useState('');

  // Gradient Table State
  const [gradientInitialA, setGradientInitialA] = useState('');
  const [gradientInitialB, setGradientInitialB] = useState('');
  const [gradientInitialC, setGradientInitialC] = useState('');
  const [gradient05A, setGradient05A] = useState('');
  const [gradient05B, setGradient05B] = useState('');
  const [gradient05C, setGradient05C] = useState('');
  const [gradient15A, setGradient15A] = useState('');
  const [gradient15B, setGradient15B] = useState('');
  const [gradient15C, setGradient15C] = useState('');
  const [gradient8A, setGradient8A] = useState('');
  const [gradient8B, setGradient8B] = useState('');
  const [gradient8C, setGradient8C] = useState('');
  const [gradient9A, setGradient9A] = useState('');
  const [gradient9B, setGradient9B] = useState('');
  const [gradient9C, setGradient9C] = useState('');
  const [gradient10A, setGradient10A] = useState('');
  const [gradient10B, setGradient10B] = useState('');
  const [gradient10C, setGradient10C] = useState('');

  // Chromatographic Conditions State
  const [flowRateMlMin, setFlowRateMlMin] = useState('');
  const [injectionVolumeUl, setInjectionVolumeUl] = useState('');
  const [runTimeMinutes, setRunTimeMinutes] = useState('');
  const [standardPrecision, setStandardPrecision] = useState('');
  const [stdCheck, setStdCheck] = useState('');

  // Solvent State
  const [solventQcReference, setSolventQcReference] = useState('');
  const [solventPreparationDate, setSolventPreparationDate] = useState('');
  const [solventExpiryDate, setSolventExpiryDate] = useState('');
  const [solventWaterMl, setSolventWaterMl] = useState('');
  const [solventMethanolMl, setSolventMethanolMl] = useState('');
  const [solventVolumePrepared, setSolventVolumePrepared] = useState('');

  // Nicotine State
  const [nicotineStandardARef, setNicotineStandardARef] = useState('');
  const [nicotineStandardBRef, setNicotineStandardBRef] = useState('');
  const [nicotineStandardPreparationDate, setNicotineStandardPreparationDate] = useState('');
  const [nicotineStandardExpiryDate, setNicotineStandardExpiryDate] = useState('');
  const [nicotineWeightMg, setNicotineWeightMg] = useState('');
  const [nicotineSolutionVolumeMl, setNicotineSolutionVolumeMl] = useState('');
  const [standardStepCompleted, setStandardStepCompleted] = useState(false);
  const [signature, setSignature] = useState('');

  // Assay Sample State
  const [blendWeightMg, setBlendWeightMg] = useState('');
  const [solventAddedMl, setSolventAddedMl] = useState('');
  const [pouchUsed, setPouchUsed] = useState('');
  const [sampleStepCompleted, setSampleStepCompleted] = useState(false);

  // Checklist State
  const [systemWashedWithBuffers, setSystemWashedWithBuffers] = useState(false);
  const [systemFlushedWithWater, setSystemFlushedWithWater] = useState(false);
  const [injectorCycles, setInjectorCycles] = useState(false);
  const [testNotesCompleted, setTestNotesCompleted] = useState(false);
  const [applicableResultsPresent, setApplicableResultsPresent] = useState(false);
  const [hplcReportAttached, setHplcReportAttached] = useState(false);
  const [allChemicalUsed, setAllChemicalUsed] = useState(false);
  const [comments, setComments] = useState('');
  const [reviewedBy, setReviewedBy] = useState('');
  const [reviewedDate, setReviewedDate] = useState('');
  const [approvedBy, setApprovedBy] = useState('');
  const [approvedDate, setApprovedDate] = useState('');

  // Save/Update state
  const [recordId, setRecordId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load existing record when editing
  useEffect(() => {
    const loadExisting = async () => {
      try {
        setSaving(true);
        const response = await apiClient.get(`nicotine-assay/${routeId}/`);
        if (!response.ok) {
          setSaving(false);
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
          return;
        }
        const d = response.data || {};
        
        // Handle new structure with reports array
        const reports = d.reports || [];
        
        // Map reports to their respective phases
        reports.forEach(report => {
          const { prep_type, prep_sub_type, ...fields } = report;
          
          if (prep_type === "MPA") {
            setPhaseAQcReference(fields.prep_id || '');
            setPhaseAPreparationDate(fields.created_at || '');
            setPhaseAExpiryDate(fields.expiry_date || '');
            setPhaseAVolumePrepared(fields.volume_prepared || '');
            setPhaseAAmmoniumAcetateG(fields.ammonium_acetate_weight ?? '');
            setPhaseAPHValue(fields.pH_reading ?? '');
          } else if (prep_type === "MPB") {
            setPhaseBQcReference(fields.prep_id || '');
            setPhaseBPreparationDate(fields.created_at || '');
            setPhaseBExpiryDate(fields.expiry_date || '');
            setPhaseBVolumePrepared(fields.volume_prepared || '');
            setPhaseBAmmoniumAcetateG(fields.ammonium_acetate_weight ?? '');
            setPhaseBPHValue(fields.pH_reading ?? '');
          } else if (prep_type === "MPC") {
            // Phase C fields
          } else if (prep_type === "MPS" && prep_sub_type === "PSS") {
            setSolventPreparationDate(fields.created_at || '');
            setSolventWaterMl(fields.water_weight ?? '');
            setSolventMethanolMl(fields.methanol_weight ?? '');
          } else if (prep_type === "MPS" && prep_sub_type === "NSS") {
            setNicotineStandardPreparationDate(fields.created_at || '');
            setNicotineStandardExpiryDate(fields.expiry_date || '');
            if (fields.nicotine_standard_type === "NSA") {
              setNicotineStandardARef(fields.prep_id || '');
            } else if (fields.nicotine_standard_type === "NSB") {
              setNicotineStandardBRef(fields.prep_id || '');
            }
          }
        });
        
        // Keep backward compatibility with old structure
        if (!reports.length) {
        // Phase A
        setPhaseAQcReference(d.phase_a_qc_reference || '');
        setPhaseAPreparationDate(d.phase_a_preparation_date || '');
        setPhaseAExpiryDate(d.phase_a_expiry_date || '');
        setPhaseAVolumePrepared(d.phase_a_volume_prepared || '');
        setPhaseAAmmoniumAcetateG(d.phase_a_ammonium_acetate_g ?? '');
        setPhaseAMethanolMl(d.phase_a_methanol_ml ?? '');
        setPhaseAPHValue(d.phase_a_ph_value ?? '');
        setPhaseAFilterType(d.phase_a_filter_type || '');
        setPhaseAStep1Completed(!!d.phase_a_step1_completed);
        setPhaseAStep2Completed(!!d.phase_a_step2_completed);
        // Phase B
        setPhaseBQcReference(d.phase_b_qc_reference || '');
        setPhaseBPreparationDate(d.phase_b_preparation_date || '');
        setPhaseBExpiryDate(d.phase_b_expiry_date || '');
        setPhaseBVolumePrepared(d.phase_b_volume_prepared || '');
        setPhaseBAmmoniumAcetateG(d.phase_b_ammonium_acetate_g ?? '');
        setPhaseBWaterMl(d.phase_b_water_ml ?? '');
        setPhaseBPHValue(d.phase_b_ph_value ?? '');
        setPhaseBFilterType(d.phase_b_filter_type || '');
        setPhaseBStep1Completed(!!d.phase_b_step1_completed);
        setPhaseBStep2Completed(!!d.phase_b_step2_completed);
        // Phase C
        setPhaseCTetrahydrofuranMl(d.phase_c_tetrahydrofuran_ml ?? '');
        setPhaseCDegasMinutes(d.phase_c_degas_minutes ?? '');
        // Gradient
        setGradientInitialA(d.gradient_initial_a ?? '');
        setGradientInitialB(d.gradient_initial_b ?? '');
        setGradientInitialC(d.gradient_initial_c ?? '');
        setGradient05A(d.gradient_05_a ?? '');
        setGradient05B(d.gradient_05_b ?? '');
        setGradient05C(d.gradient_05_c ?? '');
        setGradient15A(d.gradient_1_5_a ?? '');
        setGradient15B(d.gradient_1_5_b ?? '');
        setGradient15C(d.gradient_1_5_c ?? '');
        setGradient8A(d.gradient_8_a ?? '');
        setGradient8B(d.gradient_8_b ?? '');
        setGradient8C(d.gradient_8_c ?? '');
        setGradient9A(d.gradient_9_a ?? '');
        setGradient9B(d.gradient_9_b ?? '');
        setGradient9C(d.gradient_9_c ?? '');
        setGradient10A(d.gradient_10_a ?? '');
        setGradient10B(d.gradient_10_b ?? '');
        setGradient10C(d.gradient_10_c ?? '');
        // Conditions
        setFlowRateMlMin(d.flow_rate_ml_min || '');
        setInjectionVolumeUl(d.injection_volume_ul || '');
        setRunTimeMinutes(d.run_time_minutes || '');
        setStandardPrecision(d.standard_precision || '');
        setStdCheck(d.std_check || '');
        // Solvent
        setSolventQcReference(d.solvent_qc_reference || '');
        setSolventPreparationDate(d.solvent_preparation_date || '');
        setSolventExpiryDate(d.solvent_expiry_date || '');
        setSolventWaterMl(d.solvent_water_ml ?? '');
        setSolventMethanolMl(d.solvent_methanol_ml ?? '');
        setSolventVolumePrepared(d.solvent_volume_prepared || '');
        // Nicotine
        setNicotineStandardARef(d.nicotine_standard_a_ref || '');
        setNicotineStandardBRef(d.nicotine_standard_b_ref || '');
        setNicotineStandardPreparationDate(d.nicotine_standard_preparation_date || '');
        setNicotineStandardExpiryDate(d.nicotine_standard_expiry_date || '');
        setNicotineWeightMg(d.nicotine_weight_mg ?? '');
        setNicotineSolutionVolumeMl(d.nicotine_solution_volume_ml ?? '');
        setStandardStepCompleted(!!d.standard_step_completed);
        // Assay sample
        setBlendWeightMg(d.blend_weight_mg ?? '');
        setSolventAddedMl(d.solvent_added_ml ?? '');
        setPouchUsed(d.pouch_used ?? '');
        setSampleStepCompleted(!!d.sample_step_completed);
        // Checklist
        setSystemWashedWithBuffers(!!d.system_washed_with_buffers);
        setSystemFlushedWithWater(!!d.system_flushed_with_water);
        setInjectorCycles(!!d.injector_cycles);
        setTestNotesCompleted(!!d.test_notes_complted);
        setApplicableResultsPresent(!!d.applicable_results_present);
        setHplcReportAttached(!!d.hplc_report_attached);
        setAllChemicalUsed(!!d.all_chemical_used);
        setComments(d.comments || '');
        } // End of if (!reports.length)
        
        setRecordId(routeId);
        setSaving(false);
      } catch {
        setSaving(false);
        // ignore
      }
    };
    if (routeId) {
      loadExisting();
    } else {
      setRecordId(null);
    }
  }, [routeId]);

  const num = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = parseFloat(v);
    return Number.isNaN(n) ? null : n;
  };

  const buildPayload = () => ({
    // Phase A
    phase_a_qc_reference: phaseAQcReference || null,
    phase_a_preparation_date: phaseAPreparationDate || null,
    phase_a_expiry_date: phaseAExpiryDate || null,
    phase_a_volume_prepared: phaseAVolumePrepared || null,
    phase_a_ammonium_acetate_g: num(phaseAAmmoniumAcetateG),
    phase_a_methanol_ml: num(phaseAMethanolMl),
    phase_a_ph_value: num(phaseAPHValue),
    phase_a_filter_type: phaseAFilterType || null,
    phase_a_step1_completed: !!phaseAStep1Completed,
    phase_a_step2_completed: !!phaseAStep2Completed,

    // Phase B
    phase_b_qc_reference: phaseBQcReference || null,
    phase_b_preparation_date: phaseBPreparationDate || null,
    phase_b_expiry_date: phaseBExpiryDate || null,
    phase_b_volume_prepared: phaseBVolumePrepared || null,
    phase_b_ammonium_acetate_g: num(phaseBAmmoniumAcetateG),
    phase_b_water_ml: num(phaseBWaterMl),
    phase_b_ph_value: num(phaseBPHValue),
    phase_b_filter_type: phaseBFilterType || null,
    phase_b_step1_completed: !!phaseBStep1Completed,
    phase_b_step2_completed: !!phaseBStep2Completed,

    // Phase C
    phase_c_tetrahydrofuran_ml: num(phaseCTetrahydrofuranMl),
    phase_c_degas_minutes: num(phaseCDegasMinutes),

    // Gradient table
    gradient_initial_a: num(gradientInitialA),
    gradient_initial_b: num(gradientInitialB),
    gradient_initial_c: num(gradientInitialC),
    gradient_05_a: num(gradient05A),
    gradient_05_b: num(gradient05B),
    gradient_05_c: num(gradient05C),
    gradient_1_5_a: num(gradient15A),
    gradient_1_5_b: num(gradient15B),
    gradient_1_5_c: num(gradient15C),
    gradient_8_a: num(gradient8A),
    gradient_8_b: num(gradient8B),
    gradient_8_c: num(gradient8C),
    gradient_9_a: num(gradient9A),
    gradient_9_b: num(gradient9B),
    gradient_9_c: num(gradient9C),
    gradient_10_a: num(gradient10A),
    gradient_10_b: num(gradient10B),
    gradient_10_c: num(gradient10C),

    // Chromatographic conditions
    flow_rate_ml_min: flowRateMlMin || null,
    injection_volume_ul: injectionVolumeUl || null,
    run_time_minutes: runTimeMinutes || null,
    standard_precision: standardPrecision || null,
    std_check: stdCheck || null,

    // Solvent
    solvent_qc_reference: solventQcReference || null,
    solvent_preparation_date: solventPreparationDate || null,
    solvent_expiry_date: solventExpiryDate || null,
    solvent_water_ml: num(solventWaterMl),
    solvent_methanol_ml: num(solventMethanolMl),
    solvent_volume_prepared: solventVolumePrepared || null,

    // Nicotine standard and preparation
    nicotine_standard_a_ref: nicotineStandardARef || null,
    nicotine_standard_b_ref: nicotineStandardBRef || null,
    nicotine_standard_preparation_date: nicotineStandardPreparationDate || null,
    nicotine_standard_expiry_date: nicotineStandardExpiryDate || null,
    nicotine_weight_mg: num(nicotineWeightMg),
    nicotine_solution_volume_ml: num(nicotineSolutionVolumeMl),
    standard_step_completed: !!standardStepCompleted,

    // Assay sample
    blend_weight_mg: num(blendWeightMg),
    solvent_added_ml: num(solventAddedMl),
    pouch_used: num(pouchUsed),
    sample_step_completed: !!sampleStepCompleted,

    // Checklist
    system_washed_with_buffers: !!systemWashedWithBuffers,
    system_flushed_with_water: !!systemFlushedWithWater,
    injector_cycles: !!injectorCycles,
    test_notes_complted: !!testNotesCompleted,
    applicable_results_present: !!applicableResultsPresent,
    hplc_report_attached: !!hplcReportAttached,
    all_chemical_used: !!allChemicalUsed,
    comments: comments || null,
  });

  const handleSave = async () => {
    setSaving(true); setMessage(""); setError("");
    try {
      const payload = buildPayload();
      const response = await apiClient.post("nicotine-assay/", payload);
      if (response.ok) {
        const newId = response.data?.id ?? null;
        if (newId) setRecordId(newId);
        setMessage("Saved successfully.");
      } else {
        setError(`Save failed: ${response.status || ''} ${response.problem || ''}`.trim());
      }
    } catch (e) {
      setError(`Save error: ${e?.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!recordId) return;
    setSaving(true); setMessage(""); setError("");
    try {
      const payload = buildPayload();
      const response = await apiClient.patch(`nicotine-assay/${recordId}/`, payload);
      if (response.ok) {
        setMessage("Updated successfully.");
      } else {
        setError(`Update failed: ${response.status || ''} ${response.problem || ''}`.trim());
      }
    } catch (e) {
      setError(`Update error: ${e?.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {saving && <LoadingOverlay />}
      <div className="mb-2">
        <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
          Preparation Form
        </h1>
        <div className="flex items-center gap-2 mt-2">
          <button disabled={recordId} onClick={handleSave} className="px-3 py-1 border rounded disabled:opacity-60">
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button disabled={!recordId} onClick={handleUpdate} className="px-3 py-1 border rounded disabled:opacity-60">
            {saving ? 'Updating...' : 'Update'}
          </button>
          {message ? <span className="text-green-700 ml-2">{message}</span> : null}
          {error ? <span className="text-red-700 ml-2">{error}</span> : null}
        </div>
      </div>
      <FormReport
        // Phase A
        phaseAQcReference={phaseAQcReference}
        setPhaseAQcReference={setPhaseAQcReference}
        phaseAPreparationDate={phaseAPreparationDate}
        setPhaseAPreparationDate={setPhaseAPreparationDate}
        phaseAExpiryDate={phaseAExpiryDate}
        setPhaseAExpiryDate={setPhaseAExpiryDate}
        phaseAVolumePrepared={phaseAVolumePrepared}
        setPhaseAVolumePrepared={setPhaseAVolumePrepared}
        phaseAAmmoniumAcetateG={phaseAAmmoniumAcetateG}
        setPhaseAAmmoniumAcetateG={setPhaseAAmmoniumAcetateG}
        phaseAMethanolMl={phaseAMethanolMl}
        setPhaseAMethanolMl={setPhaseAMethanolMl}
        phaseAPHValue={phaseAPHValue}
        setPhaseAPHValue={setPhaseAPHValue}
        phaseAFilterType={phaseAFilterType}
        setPhaseAFilterType={setPhaseAFilterType}
        phaseAStep1Completed={phaseAStep1Completed}
        setPhaseAStep1Completed={setPhaseAStep1Completed}
        phaseAStep2Completed={phaseAStep2Completed}
        setPhaseAStep2Completed={setPhaseAStep2Completed}
        // Phase B
        phaseBQcReference={phaseBQcReference}
        setPhaseBQcReference={setPhaseBQcReference}
        phaseBPreparationDate={phaseBPreparationDate}
        setPhaseBPreparationDate={setPhaseBPreparationDate}
        phaseBExpiryDate={phaseBExpiryDate}
        setPhaseBExpiryDate={setPhaseBExpiryDate}
        phaseBVolumePrepared={phaseBVolumePrepared}
        setPhaseBVolumePrepared={setPhaseBVolumePrepared}
        phaseBAmmoniumAcetateG={phaseBAmmoniumAcetateG}
        setPhaseBAmmoniumAcetateG={setPhaseBAmmoniumAcetateG}
        phaseBWaterMl={phaseBWaterMl}
        setPhaseBWaterMl={setPhaseBWaterMl}
        phaseBPHValue={phaseBPHValue}
        setPhaseBPHValue={setPhaseBPHValue}
        phaseBFilterType={phaseBFilterType}
        setPhaseBFilterType={setPhaseBFilterType}
        phaseBStep1Completed={phaseBStep1Completed}
        setPhaseBStep1Completed={setPhaseBStep1Completed}
        phaseBStep2Completed={phaseBStep2Completed}
        setPhaseBStep2Completed={setPhaseBStep2Completed}
      />
      <ChromatographyReport
        // Phase C
        phaseCTetrahydrofuranMl={phaseCTetrahydrofuranMl}
        setPhaseCTetrahydrofuranMl={setPhaseCTetrahydrofuranMl}
        phaseCDegasMinutes={phaseCDegasMinutes}
        setPhaseCDegasMinutes={setPhaseCDegasMinutes}
        // Gradient
        gradientInitialA={gradientInitialA}
        setGradientInitialA={setGradientInitialA}
        gradientInitialB={gradientInitialB}
        setGradientInitialB={setGradientInitialB}
        gradientInitialC={gradientInitialC}
        setGradientInitialC={setGradientInitialC}
        gradient05A={gradient05A}
        setGradient05A={setGradient05A}
        gradient05B={gradient05B}
        setGradient05B={setGradient05B}
        gradient05C={gradient05C}
        setGradient05C={setGradient05C}
        gradient15A={gradient15A}
        setGradient15A={setGradient15A}
        gradient15B={gradient15B}
        setGradient15B={setGradient15B}
        gradient15C={gradient15C}
        setGradient15C={setGradient15C}
        gradient8A={gradient8A}
        setGradient8A={setGradient8A}
        gradient8B={gradient8B}
        setGradient8B={setGradient8B}
        gradient8C={gradient8C}
        setGradient8C={setGradient8C}
        gradient9A={gradient9A}
        setGradient9A={setGradient9A}
        gradient9B={gradient9B}
        setGradient9B={setGradient9B}
        gradient9C={gradient9C}
        setGradient9C={setGradient9C}
        gradient10A={gradient10A}
        setGradient10A={setGradient10A}
        gradient10B={gradient10B}
        setGradient10B={setGradient10B}
        gradient10C={gradient10C}
        setGradient10C={setGradient10C}
        // Conditions
        flowRateMlMin={flowRateMlMin}
        setFlowRateMlMin={setFlowRateMlMin}
        injectionVolumeUl={injectionVolumeUl}
        setInjectionVolumeUl={setInjectionVolumeUl}
        runTimeMinutes={runTimeMinutes}
        setRunTimeMinutes={setRunTimeMinutes}
        standardPrecision={standardPrecision}
        setStandardPrecision={setStandardPrecision}
        stdCheck={stdCheck}
        setStdCheck={setStdCheck}
      />
      <MobilePhaseAReport
        solventQcReference={solventQcReference}
        setSolventQcReference={setSolventQcReference}
        solventPreparationDate={solventPreparationDate}
        setSolventPreparationDate={setSolventPreparationDate}
        solventExpiryDate={solventExpiryDate}
        setSolventExpiryDate={setSolventExpiryDate}
        solventWaterMl={solventWaterMl}
        setSolventWaterMl={setSolventWaterMl}
        solventMethanolMl={solventMethanolMl}
        setSolventMethanolMl={setSolventMethanolMl}
        solventVolumePrepared={solventVolumePrepared}
        setSolventVolumePrepared={setSolventVolumePrepared}
        signature={signature}
        setSignature={setSignature}
        nicotineStandardARef={nicotineStandardARef}
        setNicotineStandardARef={setNicotineStandardARef}
        nicotineStandardBRef={nicotineStandardBRef}
        setNicotineStandardBRef={setNicotineStandardBRef}
        nicotineStandardPreparationDate={nicotineStandardPreparationDate}
        setNicotineStandardPreparationDate={setNicotineStandardPreparationDate}
        nicotineStandardExpiryDate={nicotineStandardExpiryDate}
        setNicotineStandardExpiryDate={setNicotineStandardExpiryDate}
        nicotineWeightMg={nicotineWeightMg}
        setNicotineWeightMg={setNicotineWeightMg}
        nicotineSolutionVolumeMl={nicotineSolutionVolumeMl}
        setNicotineSolutionVolumeMl={setNicotineSolutionVolumeMl}
        standardStepCompleted={standardStepCompleted}
        setStandardStepCompleted={setStandardStepCompleted}
      />
      <AssaySampleForm
        blendWeightMg={blendWeightMg}
        setBlendWeightMg={setBlendWeightMg}
        solventAddedMl={solventAddedMl}
        setSolventAddedMl={setSolventAddedMl}
        pouchUsed={pouchUsed}
        setPouchUsed={setPouchUsed}
        sampleStepCompleted={sampleStepCompleted}
        setSampleStepCompleted={setSampleStepCompleted}
        systemWashedWithBuffers={systemWashedWithBuffers}
        setSystemWashedWithBuffers={setSystemWashedWithBuffers}
        systemFlushedWithWater={systemFlushedWithWater}
        setSystemFlushedWithWater={setSystemFlushedWithWater}
        injectorCycles={injectorCycles}
        setInjectorCycles={setInjectorCycles}
        testNotesCompleted={testNotesCompleted}
        setTestNotesCompleted={setTestNotesCompleted}
        applicableResultsPresent={applicableResultsPresent}
        setApplicableResultsPresent={setApplicableResultsPresent}
        hplcReportAttached={hplcReportAttached}
        setHplcReportAttached={setHplcReportAttached}
        allChemicalUsed={allChemicalUsed}
        setAllChemicalUsed={setAllChemicalUsed}
        comments={comments}
        setComments={setComments}
        reviewedBy={reviewedBy}
        setReviewedBy={setReviewedBy}
        reviewedDate={reviewedDate}
        setReviewedDate={setReviewedDate}
        approvedBy={approvedBy}
        setApprovedBy={setApprovedBy}
        approvedDate={approvedDate}
        setApprovedDate={setApprovedDate}
      />
    </div>
  );
};

export default PreparationForm;
export {
  FormReport,
  ChromatographyReport,
  MobilePhaseAReport,
  AssaySampleForm,
  ChecklistForm,
  NicotineForm,
  StandardPreparation
};
