/*
 * AMRIT � Accessible Medical Records via Integrated Technology
 * Integrated EHR (Electronic Health Records) Solution
 *
 * Copyright (C) "Piramal Swasthya Management and Research Institute"
 *
 * This file is part of AMRIT.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see https://www.gnu.org/licenses/.
 */

import { Component, DoCheck, OnDestroy, OnInit } from '@angular/core';
import { ViewTestReportComponent } from './view-test-report/view-test-report.component';
import { ViewRadiologyUploadedFilesComponent } from '../../../../lab/view-radiology-uploaded-files/view-radiology-uploaded-files.component';
import { LabService } from '../../../../lab/shared/services';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { DoctorService, MasterdataService } from '../../../shared/services';
import { DomSanitizer } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { SetLanguageComponent } from 'src/app/app-modules/core/components/set-language.component';
import { HttpServiceService } from 'src/app/app-modules/core/services/http-service.service';
import { environment } from 'src/environments/environment';
import { IdrsscoreService } from '../../../shared/services/idrsscore.service';
import { TestInVitalsService } from '../../../shared/services/test-in-vitals.service';
import { SessionStorageService } from 'Common-UI/src/registrar/services/session-storage.service';

@Component({
  selector: 'app-test-and-radiology',
  templateUrl: './test-and-radiology.component.html',
  styleUrls: ['./test-and-radiology.component.css'],
})
export class TestAndRadiologyComponent implements OnInit, OnDestroy, DoCheck {
  current_language_set: any;
  stripsNotAvailable: any;
  testMMUResultsSubscription: any;
  enableFetosenseView = false;
  fetosenseDataToView: any;
  fetosenseTestName: any;
  imgUrl: any;
  amritFilePath: any;
  vitalsRBSResp: any = null;

  constructor(
    private doctorService: DoctorService,
    public httpServiceService: HttpServiceService,
    private dialog: MatDialog,
    private labService: LabService,
    private confirmationService: ConfirmationService,
    private idrsScoreService: IdrsscoreService,
    public sanitizer: DomSanitizer,
    private testInVitalsService: TestInVitalsService,
    readonly sessionstorage: SessionStorageService,
    private masterdataService: MasterdataService,
  ) {}

  currentLabRowsPerPage = 5;
  currentLabActivePage = 1;
  previousLabRowsPerPage = 5;
  previousLabActivePage = 1;
  rotate = true;
  beneficiaryRegID: any;
  visitID: any;
  visitCategory: any;
  ecgFindingsMap: { [key: number]: string } = {};
  ngOnInit() {
    this.beneficiaryRegID = this.sessionstorage.getItem('beneficiaryRegID');
    this.visitID = this.sessionstorage.getItem('visitID');
    this.assignSelectedLanguage();
    this.testInVitalsService.clearVitalsRBSValueInReports();
    this.testInVitalsService.clearVitalsRBSValueInReportsInUpdate();
    this.visitCategory = this.sessionstorage.getItem('visitCategory');
    this.fetchEcgAbnormalFindings();

    this.testInVitalsService.vitalRBSTestResult$.subscribe((response) => {
      if (response.visitCode) {
        if (response.rbsTestResult) {
          this.vitalsRBSResp = null;
          this.vitalsRBSResp = {
            prescriptionID: null,
            procedureID: null,
            createdDate: response.createdDate,
            procedureName: 'RBS Test',
            procedureType: 'Laboratory',
            referredVisit: false,
            componentList: [
              {
                testResultValue: response.rbsTestResult,
                remarks: response.rbsTestRemarks,
                fileIDs: [null],
                testResultUnit: 'mg/dl',
                testComponentID: null,
                componentName: null,
              },
            ],
          };
        }
      }

      this.beneficiaryRegID = this.sessionstorage.getItem('beneficiaryRegID');
      this.visitID = this.sessionstorage.getItem('visitID');
      this.visitCategory = this.sessionstorage.getItem('visitCategory');
      if (
        this.sessionstorage.getItem('referredVisitCode') === 'undefined' ||
        this.sessionstorage.getItem('referredVisitCode') === null
      ) {
        this.getTestResults(
          this.beneficiaryRegID,
          this.visitID,
          this.visitCategory,
        );
      } else {
        this.getMMUTestResults(
          this.beneficiaryRegID,
          this.visitID,
          this.visitCategory,
        );
      }
    });

    this.testInVitalsService.vitalRBSTestResultInUpdate$.subscribe(
      (vitalsresp) => {
        this.checkRBSResultInVitalsUpdate(vitalsresp);
      },
    );
  }

  ngDoCheck() {
    this.assignSelectedLanguage();
  }
  assignSelectedLanguage() {
    const getLanguageJson = new SetLanguageComponent(this.httpServiceService);
    getLanguageJson.setLanguage();
    this.current_language_set = getLanguageJson.currentLanguageObject;
  }

  ngOnDestroy() {
    if (this.testResultsSubscription)
      this.testResultsSubscription.unsubscribe();
  }

  checkRBSResultInVitalsUpdate(vitalsresp: any) {
    if (vitalsresp.rbsTestResult) {
      let vitalsRBSResponse = null;
      vitalsRBSResponse = {
        prescriptionID: null,
        procedureID: null,
        createdDate: vitalsresp.createdDate,
        procedureName: 'RBS Test',
        procedureType: 'Laboratory',
        referredVisit: false,
        componentList: [
          {
            testResultValue: vitalsresp.rbsTestResult,
            remarks: vitalsresp.rbsTestRemarks,
            fileIDs: [null],
            testResultUnit: 'mg/dl',
            testComponentID: null,
            componentName: null,
          },
        ],
      };

      this.labResults.forEach((element: any, index: any) => {
        if (
          element.procedureName === 'RBS Test' &&
          element.procedureID === null &&
          element.referredVisit === false
        )
          this.labResults.splice(index, 1);
      });

      this.labResults = [vitalsRBSResponse].concat(this.labResults);

      this.filteredLabResults = this.labResults;

      this.currentLabPageChanged({
        page: this.currentLabActivePage,
        itemsPerPage: this.currentLabRowsPerPage,
      });
    } else {
      this.labResults.forEach((element: any, index: any) => {
        if (
          element.procedureName === 'RBS Test' &&
          element.procedureID === null &&
          element.referredVisit === false
        )
          this.labResults.splice(index, 1);
      });

      this.filteredLabResults = this.labResults;

      this.currentLabPageChanged({
        page: this.currentLabActivePage,
        itemsPerPage: this.currentLabRowsPerPage,
      });
    }
  }

  fetchEcgAbnormalFindings() {
    this.masterdataService.getEcgAbnormalFindings().subscribe(
      (response: any) => {
        if (response && response.data) {
          response.data.forEach((finding: any) => {
            this.ecgFindingsMap[finding.findingID] = finding.findingName;
          });
        }
      },
      (error: any) => {
        console.error('Error fetching ECG abnormal findings:', error);
      },
    );
  }

  mapEcgFindingsToLabels(labResults: any[]) {
    if (!labResults || labResults.length === 0) {
      return;
    }
    labResults.forEach((procedure: any) => {
      if (procedure.procedureName && procedure.procedureName.includes('ECG')) {
        if (
          procedure.abnormalFindings &&
          procedure.abnormalFindings.length > 0
        ) {
          procedure.abnormalFindingLabels = procedure.abnormalFindings.map(
            (id: number) => this.ecgFindingsMap[id] || `Unknown (${id})`,
          );
        }
      }
    });
  }

  labResults: any = [];
  radiologyResults: any = [];
  archivedResults: any = [];
  fetosenseData: any = [];
  testResultsSubscription: any;
  getTestResults(beneficiaryRegID: any, visitID: any, visitCategory: any) {
    this.testResultsSubscription = this.doctorService
      .getCaseRecordAndReferDetails(beneficiaryRegID, visitID, visitCategory)
      .subscribe((res: any) => {
        if (res && res.statusCode === 200 && res.data) {
          this.labResults = res.data.LabReport.filter((lab: any) => {
            return lab.procedureType === 'Laboratory';
          });
          this.filteredLabResults = this.labResults;

          if (visitCategory === 'NCD screening') {
            this.filteredLabResults.forEach((element: any) => {
              if (element.procedureName === environment.RBSTest) {
                return element.componentList.forEach((element1: any) => {
                  if (element1.stripsNotAvailable === true) {
                    this.idrsScoreService.setReferralSuggested();
                  }
                });
              }
            });
          }

          if (this.vitalsRBSResp) {
            this.labResults = [this.vitalsRBSResp].concat(this.labResults);
          }

          this.filteredLabResults = this.labResults;

          this.radiologyResults = res.data.LabReport.filter(
            (radiology: any) => {
              return radiology.procedureType === 'Radiology';
            },
          );
          this.archivedResults = res.data.ArchivedVisitcodeForLabResult;
          this.mapEcgFindingsToLabels(this.filteredLabResults);
          this.currentLabPageChanged({
            page: this.currentLabActivePage,
            itemsPerPage: this.currentLabRowsPerPage,
          });

          this.fetosenseData = res.data.fetosenseData;
        }
      });
  }

  getMMUTestResults(beneficiaryRegID: any, visitID: any, visitCategory: any) {
    let labTestArray = [];
    let mmulabResults = [];
    let mmulabResultsRef = [];
    let respObj;
    //Calling TM Reports
    this.testResultsSubscription = this.doctorService
      .getMMUCaseRecordAndReferDetails(
        beneficiaryRegID,
        visitID,
        visitCategory,
        this.sessionstorage.getItem('visitCode'),
      )
      .subscribe((res: any) => {
        if (res && res.statusCode === 200 && res.data) {
          mmulabResults = res.data.LabReport.filter((lab: any) => {
            return lab.procedureType === 'Laboratory';
          });
          this.filteredLabResults = mmulabResults;

          //Calling MMU Reports
          this.testMMUResultsSubscription = this.doctorService
            .getMMUCaseRecordAndReferDetails(
              beneficiaryRegID,
              this.sessionstorage.getItem('referredVisitID'),
              visitCategory,
              this.sessionstorage.getItem('referredVisitCode'),
            )
            .subscribe((response: any) => {
              if (response && response.statusCode === 200 && response.data) {
                mmulabResultsRef = response.data.LabReport.filter(
                  (lab: any) => {
                    return lab.procedureType === 'Laboratory';
                  },
                );
                labTestArray = mmulabResultsRef;

                // for (
                //   let i = 0, j = this.filteredLabResults.length;
                //   i < labTestArray.length;
                //   i++, j++
                // ) {
                //   this.filteredLabResults[j] = labTestArray[i];
                // }
                // console.log('labTestArray', labTestArray);

                this.labResults = this.filteredLabResults;

                if (visitCategory === 'NCD screening') {
                  this.filteredLabResults.forEach((element: any) => {
                    if (element.procedureName === environment.RBSTest) {
                      return element.componentList.forEach((element1: any) => {
                        if (element1.stripsNotAvailable === true) {
                          this.idrsScoreService.setReferralSuggested();
                        }
                      });
                    }
                  });
                }

                if (this.vitalsRBSResp) {
                  // this.labResults.push(this.vitalsRBSResp);
                  this.labResults = [this.vitalsRBSResp].concat(
                    this.labResults,
                  );
                }

                this.filteredLabResults = this.labResults;

                this.radiologyResults = res.data.LabReport.filter(
                  (radiology: any) => {
                    return radiology.procedureType === 'Radiology';
                  },
                );

                const radiologyResponse = response.data.LabReport.filter(
                  (radiology: any) => {
                    return radiology.procedureType === 'Radiology';
                  },
                );

                const existingProcedureIDs = new Set(
                  this.radiologyResults.map((r: any) => r.procedureID),
                );
                for (let i = 0; i < radiologyResponse.length; i++) {
                  if (
                    !existingProcedureIDs.has(radiologyResponse[i].procedureID)
                  ) {
                    this.radiologyResults.push(radiologyResponse[i]);
                  }
                }

                this.archivedResults = res.data.ArchivedVisitcodeForLabResult;
                const archivedResponse =
                  response.data.ArchivedVisitcodeForLabResult;

                for (
                  let i = 0, j = this.archivedResults.length;
                  i < archivedResponse.length;
                  i++, j++
                ) {
                  this.archivedResults[j] = archivedResponse[i];
                }
                this.mapEcgFindingsToLabels(this.filteredLabResults);

                this.currentLabPageChanged({
                  page: this.currentLabActivePage,
                  itemsPerPage: this.currentLabRowsPerPage,
                });

                this.getGeneralVitalsData(beneficiaryRegID, visitID);
              }
            });
        }
      });
  }

  getGeneralVitalsData(beneficiaryRegID: any, visitID: any) {
    this.doctorService
      .getGenericVitalsForMMULabReport({
        benRegID: beneficiaryRegID,
        benVisitID: visitID,
      })
      .subscribe((vitalsData) => {
        if (vitalsData.benPhysicalVitalDetail) {
          if (vitalsData.benPhysicalVitalDetail.rbsTestResult) {
            let vitalsRBSResponse = null;
            vitalsRBSResponse = {
              prescriptionID: null,
              procedureID: null,
              createdDate: vitalsData.benPhysicalVitalDetail.createdDate,
              procedureName: 'RBS Test',
              procedureType: 'Laboratory',
              referredVisit: true,
              componentList: [
                {
                  testResultValue:
                    vitalsData.benPhysicalVitalDetail.rbsTestResult,
                  remarks: vitalsData.benPhysicalVitalDetail.rbsTestRemarks,
                  fileIDs: [null],
                  testResultUnit: 'mg/dl',
                  testComponentID: null,
                  componentName: null,
                },
              ],
            };

            this.labResults = [vitalsRBSResponse].concat(this.labResults);
            this.filteredLabResults = this.labResults;

            this.currentLabPageChanged({
              page: this.currentLabActivePage,
              itemsPerPage: this.currentLabRowsPerPage,
            });
          }
        }
      });
  }

  filteredLabResults: any = [];
  filterProcedures(searchTerm?: string) {
    if (!searchTerm) {
      this.filteredLabResults = this.labResults;
    } else {
      this.filteredLabResults = [];
      this.labResults.forEach((item: any) => {
        const value: string = '' + item.procedureName;
        if (value.toLowerCase().indexOf(searchTerm.toLowerCase()) >= 0) {
          this.filteredLabResults.push(item);
        }
      });
    }

    this.currentLabActivePage = 1;
    this.currentLabPageChanged({
      page: 1,
      itemsPerPage: this.currentLabRowsPerPage,
    });
  }
  currentLabPagedList: any = [];
  currentLabPageChanged(event: any): void {
    const startItem = (event.page - 1) * event.itemsPerPage;
    const endItem = event.page * event.itemsPerPage;
    this.currentLabPagedList = this.filteredLabResults.slice(
      startItem,
      endItem,
    );
  }

  showTestResult(fileIDs: any) {
    const ViewTestReport = this.dialog.open(
      ViewRadiologyUploadedFilesComponent,
      {
        width: '40%',
        data: {
          filesDetails: fileIDs,
          panelClass: 'dialog-width',
          disableClose: false,
        },
      },
    );
    ViewTestReport.afterClosed().subscribe((result) => {
      if (result) {
        const fileID = {
          fileID: result,
        };
        this.labService.viewFileContent(fileID).subscribe(
          (res: any) => {
            if (res.statusCode === 200) {
              const fileContent = res.data.response;
              if (fileContent) {
                window.open(fileContent, '_blank');
              }
            }
          },
          (err) => {
            this.confirmationService.alert(err.errorMessage, 'err');
          },
        );
      }
    });
  }
  enableArchiveView = false;
  archivedLabResults: any = [];
  filteredArchivedLabResults: any = [];
  archivedRadiologyResults: any = [];
  visitedDate: any;
  visitCode: any;
  showArchivedTestResult(visitCode: any) {
    const archivedReport = {
      beneficiaryRegID: this.sessionstorage.getItem('beneficiaryRegID'),
      visitCode: visitCode.visitCode,
    };
    this.doctorService
      .getArchivedReports(archivedReport)
      .subscribe((response: any) => {
        if (response.statusCode === 200) {
          this.archivedLabResults = response.data.filter((lab: any) => {
            return lab.procedureType === 'Laboratory';
          });
          this.mapEcgFindingsToLabels(this.archivedLabResults);
          this.filteredArchivedLabResults = this.archivedLabResults;
          this.previousLabPageChanged({
            page: this.previousLabActivePage,
            itemsPerPage: this.previousLabRowsPerPage,
          });
          this.archivedRadiologyResults = response.data.filter(
            (radiology: any) => {
              return radiology.procedureType === 'Radiology';
            },
          );
          this.enableArchiveView = true;
          this.visitedDate = visitCode.date;
          this.visitCode = visitCode.visitCode;
        }
      });
  }

  filterArchivedProcedures(searchTerm?: string) {
    if (!searchTerm) {
      this.filteredArchivedLabResults = this.archivedLabResults;
    } else {
      this.filteredArchivedLabResults = [];
      this.archivedLabResults.forEach((item: any) => {
        const value: string = '' + item.procedureName;
        if (value.toLowerCase().indexOf(searchTerm.toLowerCase()) >= 0) {
          this.filteredArchivedLabResults.push(item);
        }
      });
    }

    this.previousLabActivePage = 1;
    this.previousLabPageChanged({
      page: 1,
      itemsPerPage: this.previousLabRowsPerPage,
    });
  }

  previousLabPagedList: any = [];
  previousLabPageChanged(event: any): void {
    const startItem = (event.page - 1) * event.itemsPerPage;
    const endItem = event.page * event.itemsPerPage;
    this.previousLabPagedList = this.filteredArchivedLabResults.slice(
      startItem,
      endItem,
    );
  }

  showArchivedRadiologyTestResult(radiologyReport: any) {
    this.dialog.open(ViewTestReportComponent, {
      data: radiologyReport,
      width: 0.8 * window.innerWidth + 'px',
      panelClass: 'dialog-width',
      disableClose: false,
    });
  }

  resetArchived() {
    this.archivedLabResults = [];
    this.filteredArchivedLabResults = [];
    this.archivedRadiologyResults = [];
    this.visitCode = null;
    this.visitedDate = null;
    this.enableArchiveView = false;
    this.previousLabPagedList = [];
  }
  fetosenseView: Array<{ name: string; value: number }> = [];
  showFetosenseReport(fetosenseDataToshow: any) {
    this.fetosenseView = [];
    this.enableFetosenseView = true;
    this.fetosenseDataToView = fetosenseDataToshow;

    this.fetosenseTestName = fetosenseDataToshow.testName;

    this.amritFilePath = fetosenseDataToshow.aMRITFilePath;

    this.imgUrl = undefined;

    this.fetosenseView.push({
      name: 'Duration',
      value: fetosenseDataToshow.lengthOfTest,
    });
    this.fetosenseView.push({
      name: 'Mother Name',
      value: fetosenseDataToshow.partnerName,
    });
    this.fetosenseView.push({
      name: 'Mother LMP Date',
      value: fetosenseDataToshow.motherLMPDate,
    });
    this.fetosenseView.push({
      name: 'Basel Heart Rate ',
      value: fetosenseDataToshow.basalHeartRate,
    });
    this.fetosenseView.push({
      name: 'Test ID',
      value: fetosenseDataToshow.testId,
    });
    this.fetosenseView.push({
      name: 'Device ID',
      value: fetosenseDataToshow.deviceId,
    });
  }
  getTestName(foetalMonitorTestId: any) {}
  showFetosenseGraph() {
    let content = undefined;
    const reportPath = this.amritFilePath;
    const obj = {
      aMRITFilePath: reportPath,
    };
    this.doctorService.getReportsBase64(obj).subscribe(
      (response: any) => {
        if (response.statusCode === 200) {
          content = response.data.response;
          if (content !== undefined) {
            const byteCharacters = atob(content);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob1 = new Blob([byteArray], {
              type: 'application/pdf;base64',
            });
            const fileURL = URL.createObjectURL(blob1);
            this.imgUrl =
              this.sanitizer.bypassSecurityTrustResourceUrl(fileURL);
          }
        } else this.confirmationService.alert(response.errorMessage, 'error');
      },
      (err) => {
        this.confirmationService.alert(err, 'error');
      },
    );
  }
}
