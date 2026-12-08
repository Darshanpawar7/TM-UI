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

import { Component, OnInit, Inject } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import {
  MAT_SNACK_BAR_DATA,
  MatSnackBarRef,
} from '@angular/material/snack-bar';
import { SessionStorageService } from 'Common-UI/src/registrar/services/session-storage.service';
@Component({
  selector: 'app-specialist-login',
  templateUrl: './specialist-login.component.html',
  styleUrls: ['./specialist-login.component.css'],
})
export class SpecialistLoginComponent implements OnInit {
  specialistTMLoginForm!: FormGroup;
  constructor(
    @Inject(MAT_SNACK_BAR_DATA) public data: any,
    public snackBarRef: MatSnackBarRef<SpecialistLoginComponent>,
    public formBuilder: FormBuilder,
    readonly sessionstorage: SessionStorageService,
  ) {}

  ngOnInit() {
    this.specialistTMLoginForm = this.createSpecialistTMLoginForm();

    if (this.sessionstorage.getItem('swymedLogin')) {
      const swymedLoginData: any = this.sessionstorage.getItem('swymedLogin');
      const logggedInDoctor = JSON.parse(swymedLoginData).userName;
      const loginPassWord = JSON.parse(swymedLoginData).password;
      const domainValue = JSON.parse(swymedLoginData).domain;
      if (logggedInDoctor !== null && domainValue !== null && loginPassWord) {
        this.specialistTMLoginForm.patchValue({
          userName: logggedInDoctor,
          password: loginPassWord,
          domain: domainValue,
        });
      }
    }
  }

  closeSnackBar(close: any) {
    if (close) {
      this.snackBarRef.dismiss();
    } else {
      this.sessionstorage.setItem(
        'swymedLogin',
        JSON.stringify(this.specialistTMLoginForm.value),
      );
      this.snackBarRef.dismiss();
    }
  }
  dynamictype = 'password';
  showPWD() {
    this.dynamictype = 'text';
  }

  hidePWD() {
    this.dynamictype = 'password';
  }

  createSpecialistTMLoginForm() {
    return this.formBuilder.group({
      userName: null,
      password: null,
      domain: null,
    });
  }
}
