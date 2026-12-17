import { Component, OnInit, Output, Input, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { BulkScaningPaymentService } from '../../services/bulk-scaning-payment/bulk-scaning-payment.service';
import { IBSPayments } from '../../interfaces/IBSPayments';
import { Router } from '@angular/router';
import { PaymentViewService } from '../../services/payment-view/payment-view.service';
import { OrderslistService } from '../../services/orderslist.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ccpay-app-unprocessed-payments',
  templateUrl: './unprocessed-payments.component.html',
  styleUrls: ['./unprocessed-payments.component.scss'],
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true
})
export class UnprocessedPaymentsComponent implements OnInit {

  @Input('FEE_RECORDS_EXISTS') FEE_RECORDS_EXISTS: boolean;
  @Input('PAYMENTREF') PAYMENTREF: string;
  @Input('ISTURNOFF') ISTURNOFF: boolean;
  @Input('IS_BUTTON_ENABLE') IS_BUTTON_ENABLE: boolean;
  @Input('IS_OS_AMT_AVAILABLE') IS_OS_AMT_AVAILABLE: boolean;
  @Input('ISSFENABLE') ISSFENABLE: boolean;
  @Input('PAYMENTSLENGTH') PAYMENTSLENGTH: Number;
  @Input('LEVEL') LEVEL: Number;
  @Input('CCD_CASE_NUMBER') CCD_CASE_NUMBER: string;
  @Input('SELECTED_OPTION') SELECTED_OPTION: string;
  @Input('DCN_NUMBER') DCN_NUMBER: string;
  @Input('ISBSENABLE') ISBSENABLE: boolean;
  @Input('CASETYPE') CASETYPE: string;
  @Input('HAS_ACTIVE_SERVICE_REQUEST') HAS_ACTIVE_SERVICE_REQUEST: boolean = false;

  @Output() selectedUnprocessedFeeEvent: EventEmitter<string> = new EventEmitter();
  @Output() getUnprocessedFeeCount: EventEmitter<string> = new EventEmitter();
  @Output() setBspaymentdcn: EventEmitter<string> = new EventEmitter();
  @Output() setViewName: EventEmitter<string> = new EventEmitter();
  @Output() setUnProcessedPaymentServiceId: EventEmitter<string> = new EventEmitter();
  @Output() setPaymentGroupReference: EventEmitter<string> = new EventEmitter();

  viewStatus = 'main';
  unassignedRecordList: IBSPayments;
  upPaymentErrorMessage: string = null;
  ccdCaseNumber: string;
  recordId: string = null;
  isRecordExist: boolean = false;
  dcnNumber: string = null;
  selectedOption: string;
  isUnprocessedRecordSelected: boolean = true;
  isAllocateToExistingFeebtnEnabled: boolean = false;
  isMarkAsUnidentifiedbtnEnabled: boolean = false;
  isAllocatedToNewFeebtnEnabled: boolean = false;
  isExceptionCase: boolean = false;
  serviceId: string = null;
  isBulkScanEnable;
  isTurnOff: boolean = true;
  isStFixEnable;
  unassignedRecordSelectedList: IBSPayments;
  unassignedRecordListLength: number = 0;
  showContent: boolean;

  constructor(private router: Router,
    private bulkScaningPaymentService: BulkScaningPaymentService,
    private paymentViewService: PaymentViewService,
    private OrderslistService: OrderslistService
  ) { }

  ngOnInit() {
    // Todo ...
    this.ccdCaseNumber = this.CCD_CASE_NUMBER;
    this.selectedOption = this.SELECTED_OPTION ? this.SELECTED_OPTION.toLocaleLowerCase() : '';
    this.dcnNumber = this.DCN_NUMBER;
    this.isBulkScanEnable = this.ISBSENABLE;
    this.isTurnOff = this.ISTURNOFF;
    this.isStFixEnable = this.ISSFENABLE;
    this.OrderslistService.getFeeExists().subscribe((data) => this.FEE_RECORDS_EXISTS = data);
    this.getUnassignedPaymentlist();

  }

  getUnassignedPaymentlist() {
    if (this.selectedOption === 'dcn') {
      this.bulkScaningPaymentService.getBSPaymentsByDCN(this.dcnNumber).subscribe(
        unassignedPayments => {
          //  unassignedPayments['data'].map(data => data.expandable=false);
          if (unassignedPayments['data'] && unassignedPayments['data'].payments) {
            this.setValuesForUnassignedRecord(unassignedPayments['data']);
          } else if (unassignedPayments['payments']) {
            this.setValuesForUnassignedRecord(unassignedPayments);
          } else {
            this.upPaymentErrorMessage = 'error';
            this.getUnprocessedFeeCount.emit('0');
          }
        },
        (error: any) => {
          this.upPaymentErrorMessage = error;
          this.getUnprocessedFeeCount.emit('0');
        }
      );
    } else {
      this.bulkScaningPaymentService.getBSPaymentsByCCD(this.ccdCaseNumber).subscribe(
        unassignedPayments => {
          //  unassignedPayments['data'].map(data => data.expandable=false);
          if (unassignedPayments['data'] && unassignedPayments['data'].payments) {
            this.setValuesForUnassignedRecord(unassignedPayments['data']);
          } else if (unassignedPayments['payments']) {
            this.setValuesForUnassignedRecord(unassignedPayments);
          } else {
            this.upPaymentErrorMessage = 'error';
            this.getUnprocessedFeeCount.emit('0');
          }
        },
        (error: any) => {
          this.upPaymentErrorMessage = error;
          this.getUnprocessedFeeCount.emit('0');
        }
      );
    }

  }

  setValuesForUnassignedRecord(unassignedPayments) {

    this.unassignedRecordList = unassignedPayments.payments;
    if (this.unassignedRecordList) {
      this.unassignedRecordListLength = unassignedPayments.payments.length
    }
    this.serviceId = unassignedPayments.responsible_service_id;
    if (unassignedPayments['ccd_reference'] === undefined) {
      this.isExceptionCase = true;
    }
    // this.isRecordExist =  this.unassignedRecordList.length === 0;
    this.getUnprocessedFeeCount.emit(<any>this.unassignedRecordList.length);
    this.unprocessedPaymentSelectEvent(this.unassignedRecordList);
  }

  formatUnassignedRecordId(ID: Number) {
    return `unassignrecord-${ID}`;
  }

  trimUnderscore(method: string) {
    return this.bulkScaningPaymentService.removeUnwantedString(method, ' ');
  }

  redirectToFeeSearchPage(event: any, dcn_reference: any) {
    event.preventDefault();
    this.recordId = dcn_reference;
    let url = this.isBulkScanEnable ? '&isBulkScanning=Enable' : '&isBulkScanning=Disable';
    url += this.ISTURNOFF ? '&isTurnOff=Enable' : '&isTurnOff=Disable';
    url += this.isStFixEnable ? '&isStFixEnable=Enable' : '&isStFixEnable=Disable';
    url += `&caseType=${this.CASETYPE}`;

    this.router.navigateByUrl(`/fee-search?selectedOption=${this.selectedOption}&ccdCaseNumber=${this.ccdCaseNumber}&dcn=${this.recordId}${url}`);
  }

  loadUnsolicitedPage(viewName: string, dcn_reference: any) {
    this.recordId = dcn_reference;
    this.setBspaymentdcn.emit(this.recordId);
    this.setViewName.emit(viewName);
  }

  unprocessedPaymentSelectEvent(selectedRecordReference: any) {
    this.isUnprocessedRecordSelected = true;
    this.validateButtons();
    this.selectedUnprocessedFeeEvent.emit(selectedRecordReference);
  }

  resetButtons() {
    this.isUnprocessedRecordSelected = false;
    this.isAllocateToExistingFeebtnEnabled = false;
    this.isMarkAsUnidentifiedbtnEnabled = false;
    this.isAllocatedToNewFeebtnEnabled = false;
  }

  goToAllocatePage(dcn_reference: any) {
    this.setBspaymentdcn.emit(dcn_reference);
    this.setUnProcessedPaymentServiceId.emit(this.serviceId);

    if (this.ISTURNOFF) {
      this.setPaymentGroupReference.emit(this.PAYMENTREF);
      this.setViewName.emit('fee-summary');
    } else {
      this.setPaymentGroupReference.emit(null);
      this.setViewName.emit('allocate-payments');
    }

  }

  validateButtons() {
    setTimeout(() => {
      if (this.isUnprocessedRecordSelected && this.isExceptionCase) {
        this.isMarkAsUnidentifiedbtnEnabled = true;
      } else if (this.isUnprocessedRecordSelected && !this.isExceptionCase && !this.FEE_RECORDS_EXISTS) {
        this.isAllocateToExistingFeebtnEnabled = false;
        this.isAllocatedToNewFeebtnEnabled = true;
      } else if (this.isUnprocessedRecordSelected && !this.isExceptionCase && this.FEE_RECORDS_EXISTS) {
        if (!this.ISTURNOFF) {
          this.isAllocateToExistingFeebtnEnabled = true;
          this.isAllocatedToNewFeebtnEnabled = false;
        } else {
          this.isAllocateToExistingFeebtnEnabled = this.IS_OS_AMT_AVAILABLE;
          this.isAllocatedToNewFeebtnEnabled = true;
        }
      }

      this.applyCancelledServiceRequestButtonState();
    }, 4000);
  }

  private applyCancelledServiceRequestButtonState(): void {
    if (!this.isUnprocessedRecordSelected || this.isExceptionCase) {
      return;
    }

    if (this.HAS_ACTIVE_SERVICE_REQUEST === true) {
      this.isAllocateToExistingFeebtnEnabled = true;
      this.isAllocatedToNewFeebtnEnabled = false;
    } else {
      this.isAllocateToExistingFeebtnEnabled = false;
      this.isAllocatedToNewFeebtnEnabled = true;
    }
  }
  unprocessedPaymentUnSelectEvent(event: any) {
    event.preventDefault();
    this.recordId = null;
    this.isUnprocessedRecordSelected = false;
    this.isAllocateToExistingFeebtnEnabled = false;
    this.isAllocatedToNewFeebtnEnabled = false;
    this.isMarkAsUnidentifiedbtnEnabled = false;
    //this.validateButtons();
    this.selectedUnprocessedFeeEvent.emit('');
  }

  showDetailRow(event: any, obj: any, i: any) {
    event.preventDefault();

    this.unassignedRecordSelectedList = obj;

  }
}
