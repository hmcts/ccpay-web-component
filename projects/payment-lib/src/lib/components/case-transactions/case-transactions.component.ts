import {Component, forwardRef, Inject, Input, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {IPaymentGroup} from '../../interfaces/IPaymentGroup';
import {CaseTransactionsService} from '../../services/case-transactions/case-transactions.service';
import {BulkScaningPaymentService} from '../../services/bulk-scaning-payment/bulk-scaning-payment.service';
import {PaymentViewService} from '../../services/payment-view/payment-view.service';
import {OrderslistService} from '../../services/orderslist.service';
import {IFee} from '../../interfaces/IFee';
import {IPayment} from '../../interfaces/IPayment';
import {IRemission} from '../../interfaces/IRemission';
import {IPaymentView} from '../../interfaces/IPaymentView';
import {IOrderReferenceFee} from '../../interfaces/IOrderReferenceFee';
import {Router} from '@angular/router';
import {ServiceRequestComponent} from '../service-request/service-request.component';
import {UnprocessedPaymentsComponent} from '../unprocessed-payments/unprocessed-payments.component';
import {CommonModule} from '@angular/common';
import {AddRemissionComponent} from '../add-remission/add-remission.component';
import {RefundStatusComponent} from '../refund-status/refund-status.component';
import {CcdHyphensPipe} from '../../pipes/ccd-hyphens.pipe';
import {CapitalizePipe} from '../../pipes/capitalize.pipe';
import {FormsModule} from '@angular/forms';
import {RpxTranslationModule} from 'rpx-xui-translation';
import type { PaymentLibComponent } from '../../payment-lib.component';

type PaymentLibAlias = PaymentLibComponent;

const BS_ENABLE_FLAG = 'bulk-scan-enabling-fe';

@Component({
  selector: 'ccpay-case-transactions',
  templateUrl: './case-transactions.component.html',
  styleUrls: ['./case-transactions.component.css'],
  imports: [
    CommonModule,
    forwardRef(() => ServiceRequestComponent),
    forwardRef(() => UnprocessedPaymentsComponent),
    forwardRef(() => AddRemissionComponent),
    RefundStatusComponent,
    CcdHyphensPipe,
    CapitalizePipe,
    FormsModule,
    RpxTranslationModule
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true
})
export class CaseTransactionsComponent implements OnInit {
  @Input('LOGGEDINUSERROLES') LOGGEDINUSERROLES: string[];
  @Input() isTakePayment: boolean;
  @Input() isFromServiceRequestPage: boolean;
  takePayment: boolean;
  ccdCaseNumber: string;
  excReference: string;
  paymentGroups: any[] = [];
  payments: IPayment[] = [];
  nonPayments: IPayment[] = [];
  allPayments: IPayment[] = [];
  remissions: IRemission[] = [];
  fees: IFee[] = [];
  errorMessage: string;
  totalFees: number = 0;
  totalPayments: number = 0;
  totalNonOffPayments: number;
  totalRemissions: number = 0;
  selectedOption: string;
  dcnNumber: string;
  paymentRef: string;
  hasActiveServiceRequest: boolean = false;
  isTurnOff: boolean;
  isRefundRemission: boolean = true;
  isStrategicFixEnable: boolean;
  isAddFeeBtnEnabled: boolean = true;
  isExceptionRecord: boolean = false;
  isUnprocessedRecordSelected: boolean = false;
  exceptionRecordReference: string;
  isAnyFeeGroupAvilable: boolean = true;
  isHistoricGroupAvailable: boolean = false;
  isBulkScanEnable;
  isRemissionsMatch: boolean;
  viewStatus = 'main';
  isRemoveBtnDisabled: boolean = false;
  feeId: IFee;
  totalCaseAmountDue: number = 0;
  overPaymentAmount: number = 0;
  unprocessedRecordCount: number;
  isFeeRecordsExist: boolean = false;
  isGrpOutstandingAmtPositive: boolean = false;
  totalRefundAmount: number;
  caseType: String;
  // lsCcdNumber: any = ls.get<any>('ccdNumber');
  payment: IPayment;
  paymentGroup: IPaymentGroup;
  paymentView: IPaymentView;

  //Order changes
  orderDetail: any[] = [];

  isAddRemissionEnable: boolean = false;
  orderRemissionDetails: any[] = [];
  orderLevelFees: IOrderReferenceFee[] = [];
  ispaymentGroupApisuccess: boolean = false;
  cpoDetails: any[] = null;
  orderRef: string;
  orderStatus: string;
  orderCancelReason: string;
  orderCancelDate: Date | null = null;
  cancelled: boolean = false;
  cancelledBy: string = '';
  dateCancelled: Date | null = null;
  orderParty: string;
  orderCreated: Date;
  orderCCDEvent: string;
  serviceRequestValue: string;
  orderAddBtnEnable: boolean;
  orderFeesTotal: number = 0.00;
  orderRemissionTotal: number = 0.00;
  orderTotalPayments: number = 0.00;
  orderPendingPayments: number = 0.00;
  isCPODown: boolean;
  test: boolean;
  isPBA: boolean = false;
  isIssueRefunfBtnEnable: boolean = false;
  isAddRemissionBtnEnabled: boolean = false;
  isRefundRemissionBtnEnable: boolean = false;
  allowedRolesToAccessRefund = ['payments-refund-approver', 'payments-refund'];
  isEligible4PBAPayment = ['pui-finance-manager', 'pui-user-manager', 'pui-organisation-manager', 'pui-case-manager'];
  currentDate = new Date();
  //isFromServiceRequestPage: boolean;
  navigationpage: string;
  remissionFeeAmt: number;
  constructor(private router: Router,
    private paymentViewService: PaymentViewService,
    private bulkScaningPaymentService: BulkScaningPaymentService,
    private caseTransactionsService: CaseTransactionsService,
    @Inject('PAYMENT_LIB') private paymentLibComponent: PaymentLibAlias,
    private OrderslistService: OrderslistService
  ) { }

  ngOnInit() {
    this.navigationpage = '';
    if (this.OrderslistService.getpaymentPageView() !== null) {
      this.OrderslistService.getpaymentPageView().subscribe((data) => this.paymentView = data);
    }
    if ((this.LOGGEDINUSERROLES === undefined || this.LOGGEDINUSERROLES.length === 0) && this.OrderslistService.getUserRolesList() !== null) {
      this.OrderslistService.getUserRolesList().subscribe((data) => this.LOGGEDINUSERROLES = data);
    }
    if (this.OrderslistService.getnavigationPageValue() !== null) {
      this.OrderslistService.getnavigationPageValue().subscribe((data) => this.navigationpage = data);
    }

    if (this.paymentView !== undefined && this.paymentView !== null && this.paymentView.payment_group_reference !== undefined && this.navigationpage === 'paymentdetailspage') {
      this.goToPayementView(this.paymentView.payment_group_reference, this.paymentView.reference, this.paymentView.method);
    }
    this.isGrpOutstandingAmtPositive = false;
    this.ccdCaseNumber = this.paymentLibComponent.CCD_CASE_NUMBER;
    this.caseType = this.paymentLibComponent.CASETYPE;
    if (this.paymentLibComponent.CCD_CASE_NUMBER === '') {
      this.ccdCaseNumber = this.paymentLibComponent.EXC_REFERENCE;
    }
    this.excReference = this.paymentLibComponent.EXC_REFERENCE;
    this.takePayment = this.paymentLibComponent.TAKEPAYMENT;

    const serviceRequest = this.paymentLibComponent.SERVICEREQUEST;
    if (serviceRequest !== undefined && serviceRequest.toString() === 'true') {
      this.serviceRequestValue = 'true';
    } else {
      this.serviceRequestValue = 'false';
      this.paymentLibComponent.isFromServiceRequestPage = false;
    }
    this.isBulkScanEnable = this.paymentLibComponent.ISBSENABLE;
    this.dcnNumber = this.paymentLibComponent.DCN_NUMBER;
    this.selectedOption = this.paymentLibComponent.SELECTED_OPTION.toLocaleLowerCase();
    this.isTurnOff = this.paymentLibComponent.ISTURNOFF;
    this.isStrategicFixEnable = this.paymentLibComponent.ISSFENABLE;
    if (!this.isTurnOff) {
      // if (this.lsCcdNumber !== this.ccdCaseNumber) {
      //   this.router.navigateByUrl(`/ccd-search?takePayment=true`);
      // }

      this.caseTransactionsService.getPaymentGroups(this.ccdCaseNumber).subscribe(
        paymentGroups => {
          this.isAnyFeeGroupAvilable = true;
          this.paymentGroups = Array.isArray(paymentGroups)
            ? paymentGroups
            : (paymentGroups?.['payment_groups'] ?? []);
          this.calculateAmounts();
          this.calculateOrderFeesAmounts();
          this.calculateRefundAmount();
          this.calculateAmountDueTo();
          this.calculateOverpaymentBasedOnRemission();
          this.validateAmountDueTo();
          this.calculateOverpaymentBaseOnAcceptedRefund();
          if (this.isFromServiceRequestPage) {
            this.OrderslistService.getSelectedOrderRefId().subscribe((data) => this.orderRef = data);
            this.goToOrderViewDetailSection(this.orderRef);
          } else {
            this.paymentViewService.getPartyDetails(this.ccdCaseNumber).subscribe(
              response => {
                this.cpoDetails = JSON.parse(response).content;

              },
              (error: any) => {
                this.errorMessage = <any>error ? error.replace(/"/g, "") : "";
                this.isCPODown = true;
              }
            );

          }


        },
        (error: any) => {
          this.errorMessage = <any>error ? error.replace(/"/g, "") : "";
          this.isAnyFeeGroupAvilable = false;
          this.setDefaults();
        }
      );
    } else {
      this.caseTransactionsService.getPaymentGroups(this.ccdCaseNumber).subscribe(
        paymentGroups => {
          this.isAnyFeeGroupAvilable = true;
          this.paymentGroups = Array.isArray(paymentGroups)
            ? paymentGroups
            : (paymentGroups?.['payment_groups'] ?? []);
          this.calculateAmounts();
          this.calculateOrderFeesAmounts();
          this.calculateAmountDueTo();
          this.calculateOverpaymentBasedOnRemission();
          this.validateAmountDueTo();
          this.calculateOverpaymentBaseOnAcceptedRefund();
          this.totalRefundAmount = this.calculateRefundAmount();
          this.paymentViewService.getPartyDetails(this.ccdCaseNumber).subscribe(
            response => {
              this.cpoDetails = JSON.parse(response).content;

            },
            (error: any) => {
              this.errorMessage = <any>error ? error.replace(/"/g, "") : "";
              this.setDefaults();
              this.isCPODown = true;
            }
          );

        },
        (error: any) => {
          this.errorMessage = <any>error ? error.replace(/"/g, "") : "";
          this.isAnyFeeGroupAvilable = false;
          this.setDefaults();
        }
      );
    }

    if (this.paymentGroups !== undefined) {
      this.checkForExceptionRecord();
    }

    if (this.OrderslistService.getisFromServiceRequestPages() !== null) {
      this.OrderslistService.getisFromServiceRequestPages().subscribe((data) => this.isFromServiceRequestPage = data);
    }

  }

  setDefaults(): void {
    this.totalPayments = 0.00;
    this.totalRemissions = 0.00;
    this.totalNonOffPayments = 0.00;
    this.totalFees = 0.00;
  }

  getAllocationStatus(payments: any) {

    let paymentAllocation = payments.payment_allocation,
      isAllocationStatusExist = paymentAllocation.length > 0;
    return isAllocationStatusExist ? paymentAllocation[0].allocation_status : '-';
    //return "-";

  }

  checkForExceptionRecord(): void {

    if (this.paymentGroups.length === 0 && (this.selectedOption.toLocaleLowerCase() === 'ccdorexception' || this.selectedOption.toLocaleLowerCase() === 'rc')) {
      this.bulkScaningPaymentService.getBSPaymentsByCCD(this.ccdCaseNumber).subscribe(
        recordData => {
          if (recordData['data'] && recordData['data'].exception_record_reference && recordData['data'].exception_record_reference.length > 0 && recordData['data'].ccd_reference > 0) {
            this.isExceptionRecord = false;
            this.isAddFeeBtnEnabled = true;
          }

          if (recordData['data'] && recordData['data'].exception_record_reference && recordData['data'].exception_record_reference.length > 0 && recordData['data'].ccd_reference === undefined) {
            this.isExceptionRecord = true;
            this.isAddFeeBtnEnabled = false;
          }

          if (recordData['data'] && recordData['data'].exception_record_reference && recordData['data'].exception_record_reference.length === undefined && recordData['data'].ccd_reference > 0) {
            this.isExceptionRecord = false;
            this.isAddFeeBtnEnabled = true;
          }
        });
    }

    if (this.paymentGroups.length === 0 && this.selectedOption.toLocaleLowerCase() === 'dcn') {
      if (this.paymentLibComponent.CCD_CASE_NUMBER.length > 0 && this.paymentLibComponent.EXC_REFERENCE.length > 0) {
        this.isExceptionRecord = false;
        this.isAddFeeBtnEnabled = true;
      } else if (this.paymentLibComponent.CCD_CASE_NUMBER.length === 0 && this.paymentLibComponent.EXC_REFERENCE.length > 0) {
        this.isExceptionRecord = true;
        this.isAddFeeBtnEnabled = false;
      } else {
        this.isExceptionRecord = false;
        this.isAddFeeBtnEnabled = true;
      }
    }
    if (this.paymentGroups.length > 0)
      this.paymentGroups.forEach(paymentGroup => {
        if (paymentGroup.payments) {
          paymentGroup.payments.forEach(payment => {
            if (payment.case_reference !== undefined && payment.ccd_case_number === undefined) {
              this.isExceptionRecord = true;
              this.isAddFeeBtnEnabled = false;
            } else {
              this.isExceptionRecord = false;
              this.isAddFeeBtnEnabled = true;
            }

          });
        }
      });
  }

  calculateOrderFeesAmounts(): void {
    let feesTotal = 0.00;
      this.paymentGroups.forEach(paymentGroup => {

      this.resetOrderVariables();
        if (paymentGroup.fees) {
          paymentGroup.fees.forEach(fee => {

              this.orderFeesTotal = this.addCurrency(this.orderFeesTotal, fee.calculated_amount);
              this.overPaymentAmount = this.addCurrency(this.overPaymentAmount, fee.over_payment);
              this.paymentLibComponent.overPaymentAmount = this.overPaymentAmount;
            }
          )
        }
      if (paymentGroup.remissions) {
        paymentGroup.remissions.forEach(remission => {
          this.orderRemissionTotal = this.addCurrency(this.orderRemissionTotal, remission.hwf_amount);
        });
      }

      if (paymentGroup.payments) {
        const isFeeOverPaymentExist = this.overPaymentAmount === 0;
        paymentGroup.payments.forEach(payment => {
          if (isFeeOverPaymentExist) {
            this.overPaymentAmount = this.addCurrency(this.overPaymentAmount, payment.over_payment)
            this.paymentLibComponent.overPaymentAmount = this.overPaymentAmount;
          }
          if (payment.status.toUpperCase() === 'SUCCESS') {
            this.orderTotalPayments = this.addCurrency(this.orderTotalPayments, payment.amount);
          }
        });
      }

      // this.orderPendingPayments = (this.orderFeesTotal - this.orderRemissionTotal) - this.orderTotalPayments;
      if (paymentGroup.service_request_status === 'Paid') {
        this.orderStatus = paymentGroup.service_request_status;
        this.orderAddBtnEnable = false;
      } else if (paymentGroup.service_request_status === 'Partially paid' || paymentGroup.service_request_status === 'Not paid') {
        this.orderStatus = paymentGroup.service_request_status;
        this.orderAddBtnEnable = true;
      } else if (paymentGroup.service_request_status === 'Disputed') {
        this.orderStatus = paymentGroup.service_request_status;
        this.orderAddBtnEnable = true;
      }else if (paymentGroup.service_request_status === 'Cancelled') {
        this.orderStatus = paymentGroup.service_request_status;
        this.orderAddBtnEnable = false;
      }

      if (this.cpoDetails !== null && this.cpoDetails.length !== 0 ) {
        let index = -1;
        this.cpoDetails.forEach((cpo, i) =>{
                    if(cpo.orderReference == this.orderRef){
                    index = i;
                    }
              });
        this.orderLevelFees.push({
          orderRefId: paymentGroup['payment_group_reference'],
          orderTotalFees: this.orderFeesTotal,
          orderStatus: this.orderStatus,
          orderParty: this.cpoDetails[index].responsibleParty,
          orderCCDEvent: this.cpoDetails[index].action,
          orderCreated: paymentGroup['date_created'],
          orderAddBtnEnable: this.orderAddBtnEnable,
          orderCancelReason: paymentGroup['cancellation_reason'],
          orderCancelDate: paymentGroup['date_cancelled']});

      } else {
        this.orderLevelFees.push({
          orderRefId: paymentGroup['payment_group_reference'],
          orderTotalFees: this.orderFeesTotal,
          orderStatus: this.orderStatus,
          orderParty: '',
          orderCCDEvent: '',
          orderCreated: paymentGroup['date_created'],
          orderAddBtnEnable: this.orderAddBtnEnable,
          orderCancelReason: paymentGroup['cancellation_reason'],
          orderCancelDate: paymentGroup['date_cancelled'] });
      }

      if (this.orderStatus !== 'Paid') {
        this.OrderslistService.setOrdersList(this.orderLevelFees);
      }
    });
  };

  resetOrderVariables(): void {
    this.orderFeesTotal = 0.00;
    this.orderTotalPayments = 0.00;
    this.orderRemissionTotal = 0.00;
    this.orderPendingPayments = 0.00;
    this.isAddFeeBtnEnabled = true;

  };

  goToOrderViewDetailSection(orderReferenceObj: any) {
    if (this.isFromServiceRequestPage) {
      this.OrderslistService.setOrderRefId(orderReferenceObj);
      this.orderRef = orderReferenceObj;
    } else {
      this.OrderslistService.setOrderRefId(orderReferenceObj.orderRefId);
      this.orderRef = orderReferenceObj.orderRefId;
    }

    this.orderFeesTotal = 0.00;
    this.orderRemissionTotal = 0.00;
    this.orderTotalPayments = 0.00;
    this.orderPendingPayments = 0.00;

    this.orderDetail = this.paymentGroups.filter(x => x.payment_group_reference === this.orderRef);
    this.orderDetail.forEach(orderDetail => {
      if (orderDetail.fees) {
        orderDetail.fees.forEach(fee => {
          this.orderFeesTotal = this.addCurrency(this.orderFeesTotal, fee.calculated_amount);
        });
      }
      if (orderDetail.remissions) {
        orderDetail.remissions.forEach(remission => {
          this.orderRemissionTotal = this.addCurrency(this.orderRemissionTotal, remission.hwf_amount);
        });
        if (orderDetail.payments) {
          this.payment = orderDetail.payments[0];
          orderDetail.payments.forEach(payment => {
            if (payment.status.toUpperCase() === 'SUCCESS') {
              this.orderTotalPayments = this.addCurrency(this.orderTotalPayments, payment.amount);
            }
          });
        }
      }
      this.orderStatus = orderDetail.service_request_status;
      this.orderCancelReason = orderDetail.cancellation_reason || '';
      this.orderCancelDate = orderDetail.date_cancelled
        ? new Date(orderDetail.date_cancelled)
        : null;
      this.OrderslistService.setorderCancelReason(this.orderCancelReason);
      this.OrderslistService.setorderCancelDate(this.orderCancelDate);
    });

    let position = -1;
    if (this.cpoDetails !== null && this.cpoDetails.length !==0) {
    this.cpoDetails.forEach((cpo, i) =>{
      if(cpo.orderReference == this.orderRef){
      position = i;
      }
    });

      if (position !== -1) {
          this.orderParty = this.cpoDetails[position].responsibleParty;
          this.orderCreated = this.cpoDetails[position].createdTimestamp;
          this.orderCCDEvent = this.cpoDetails[position].action;
      }
    } else {
      this.orderParty = '';
      this.orderCCDEvent = '';
      this.orderCreated = orderReferenceObj.orderCreated;
    }
    this.viewStatus = 'order-full-view';
  }

  redirectToOrderFeeSearchPage(event: any, orderef: any) {
    if (orderef.orderAddBtnEnable) {
      event.preventDefault();
      this.paymentLibComponent.bspaymentdcn = null;
      this.paymentLibComponent.paymentGroupReference = orderef.orderRefId;
      this.paymentLibComponent.isTurnOff = this.isTurnOff;
      this.paymentLibComponent.viewName = 'fee-summary';
      this.viewStatus = 'fee-summary'
    }
  }

  calculateAmounts(): void {
    let feesTotal = 0.00,
      paymentsTotal = 0.00,
      remissionsTotal = 0.00,
      nonOffLinePayment = 0.00;

    this.paymentGroups.forEach(paymentGroup => {
      if (paymentGroup.fees) {
        paymentGroup.fees.forEach(fee => {
          // new feature Apportionment toggle changes
          if (!this.isTurnOff) {
            if (fee.date_created) {
              const amountDueIsUndefined = fee.amount_due === undefined;
              const amountDueIsNotPositive = fee.amount_due <= 0;

              if (paymentGroup.service_request_status !== 'Cancelled') {
                if (amountDueIsUndefined) {
                  this.totalCaseAmountDue = this.addCurrency(
                    this.totalCaseAmountDue,
                    fee.net_amount
                  );
                } else if (!amountDueIsNotPositive) {
                  this.totalCaseAmountDue = this.addCurrency(
                    this.totalCaseAmountDue,
                    fee.amount_due
                  );
                }
              }
            }
            fee['payment_group_reference'] = paymentGroup['payment_group_reference'];
            this.fees.push(fee);
          } else {
            feesTotal = this.addCurrency(feesTotal, fee.calculated_amount);
            this.fees.push(fee);
          }

        });
      }
      if (this.isTurnOff) {
        this.totalFees = feesTotal;
      }

      if (paymentGroup.payments) {
        paymentGroup.payments.forEach(payment => {
          // new feature Apportionment toggle changes
          if (!this.isTurnOff) {
            let allocationLen = payment.payment_allocation;

            if (payment.status.toUpperCase() === 'SUCCESS') {
              paymentsTotal = this.addCurrency(paymentsTotal, payment.amount);
              if (allocationLen.length === 0 || allocationLen.length > 0 && allocationLen[0].allocation_status === 'Allocated') {
                nonOffLinePayment = this.addCurrency(nonOffLinePayment, payment.amount);
              }
              if (allocationLen.length > 0) {
                this.nonPayments.push(payment);
              }
            }
            if (allocationLen.length === 0) {
              this.payments.push(payment);
            }
            payment.paymentGroupReference = paymentGroup.payment_group_reference;
            this.allPayments.push(payment);
          } else {
            if (payment.status.toUpperCase() === 'SUCCESS') {
              paymentsTotal = this.addCurrency(paymentsTotal, payment.amount);
              this.payments.push(payment);
            }
            payment.paymentGroupReference = paymentGroup.payment_group_reference;
            this.allPayments.push(payment);
          }
        });
      }
      this.totalPayments = paymentsTotal;
      // new feature Apportionment toggle changes
      if (!this.isTurnOff) {
        this.totalNonOffPayments = nonOffLinePayment;
      }


      if (paymentGroup.fees) {
        paymentGroup.fees.forEach(fee => {
            feesTotal = this.addCurrency(feesTotal, fee.calculated_amount);
            this.fees.push(fee);
          }
        )
      }

      if (paymentGroup.remissions) {
        paymentGroup.remissions.forEach(remisison => {
          remissionsTotal = this.addCurrency(remissionsTotal, remisison.hwf_amount);
          this.remissions.push(remisison);
        });
      }
      this.totalFees = feesTotal;
      this.totalRemissions = remissionsTotal;
    });

  }


  isThereRemissions(): boolean {
    let result = false;
    this.paymentGroups.forEach(paymentGroup => {
      if (paymentGroup.remissions != null && paymentGroup.remissions.length > 0) {
        result = true;
      }
    });
    return result;
  }

  calculateOverpaymentBasedOnRemission() {
    // This sept is done to calculate a possible over payment due to remissions on fees.
    if (this.isThereRemissions()) {
      let newValue = this.totalPayments - (this.getOrderFeesTotalOrTotalFees() - this.totalRemissions);
      if (newValue > 0){
        this.overPaymentAmount = newValue;
        this.paymentLibComponent.overPaymentAmount = this.overPaymentAmount;
      }
    }
  }

  getOrderFeesTotalOrTotalFees() : number {
    //It means that there is more than one service request.
    if( (this.getNumberOfFeesPerCaseTransaction() > 1)
      && (this.getNumberOfFeesPerCaseTransaction() >= this.remissions.length )) {
      return this.totalFees;
    }
    return this.orderFeesTotal;
  }



  getNumberOfFeesPerCaseTransaction(): number {
    return this.paymentGroups.reduce((total, group) => { return total + (group.fees?.length || 0); }, 0);
  }


  calculateAmountDueTo() {
    if (this.isThereRemissions()) {
      let newValue = this.totalPayments - (this.orderFeesTotal - this.totalRemissions);
      if (newValue <= 0) {
        this.totalCaseAmountDue = Math.abs(newValue);
      }
    }
  }

  validateAmountDueTo() {
    // if there is an overPayment there is not need to add due to amount.
    if (this.overPaymentAmount > 0) {
      this.totalCaseAmountDue = 0;
    }
  }

  calculateOverpaymentBaseOnAcceptedRefund() {
    // This sept is done to re calculate the final over payments values based on accepted refunds.
    this.paymentGroups.forEach(paymentGroup => {
      if (paymentGroup.refunds != null && paymentGroup.refunds.length > 0) {

          this.paymentLibComponent.refunds = paymentGroup.refunds;

          paymentGroup.refunds.forEach(refund => {

          if (refund.refund_status.name === 'Accepted') {
            let newValue = this.overPaymentAmount - refund.amount;
            if (newValue < 0) {
              this.overPaymentAmount = 0;
            } else {
              this.overPaymentAmount = newValue;
            }
          }
          this.paymentLibComponent.overPaymentAmount = this.overPaymentAmount;
        });
      }
    });
  }

  canItCalculateAmountDueForRemission(): boolean {
    return (this.overPaymentAmount < 0);
  }

  calculateRefundAmount() {
    this.canUpdateServiceRequest();

    if (!this.isTurnOff) {

      let isNewPaymentGroup = false;

      this.paymentGroups.forEach((paymentGroup, index) => {
        let grpOutstandingAmount = 0.00,
          feesTotal = 0.00,
          paymentsTotal = 0.00,
          remissionsTotal = 0.00,
          fees = [];

        if (paymentGroup.fees) {
          // this.isFeeRecordsExist = true;
          paymentGroup.fees.forEach(fee => {
            feesTotal = this.addCurrency(feesTotal, fee.calculated_amount);

            this.isRemissionsMatch = false;
            if (paymentGroup.remissions) {
              paymentGroup.remissions.forEach(rem => {
                if (rem.fee_code === fee.code) {
                  this.isRemissionsMatch = true;
                  fee['remissions'] = rem;
                  // if(!fees.find(k => k.code=fee.code))
                  // {
                  fees.push(fee);
                  //}
                }
              });
            }
            if (!this.isRemissionsMatch) {
              fees.push(fee);
            }

            if (fee.date_created) {
              isNewPaymentGroup = true;
            } else {
              this.isHistoricGroupAvailable = true;
              this.paymentGroups[index]['old'] = true;
            }
          });
          this.paymentGroups[index].fees = fees;
        }
        if (paymentGroup.payments) {
          paymentGroup.payments.forEach(payment => {
            if (payment.status.toUpperCase() === 'SUCCESS') {
              paymentsTotal = this.addCurrency(paymentsTotal, payment.amount);
            }
          });
        }

        if (paymentGroup.remissions) {
          paymentGroup.remissions.forEach(remission => {
            remissionsTotal = this.addCurrency(remissionsTotal, remission.hwf_amount);
          });
        }
        grpOutstandingAmount = (feesTotal - remissionsTotal) - paymentsTotal;
        if (grpOutstandingAmount > 0 && isNewPaymentGroup) {
          this.isAnyFeeGroupAvilable = true;
          this.isFeeRecordsExist = true;
          this.paymentRef = paymentGroup.payment_group_reference;
        }
        if (paymentGroup.fees && paymentGroup.fees.length > 0 && grpOutstandingAmount <= 0 && isNewPaymentGroup) {
          this.isAnyFeeGroupAvilable = false;
        }
      });
      if ((!isNewPaymentGroup && this.isHistoricGroupAvailable) || (!isNewPaymentGroup && !this.isHistoricGroupAvailable)) {
        this.isAnyFeeGroupAvilable = false;
      }
    } else {
      let totalRefundAmount = 0,
        isFeeAmountZero = false;
      this.paymentGroups.forEach(paymentGroup => {
        let grpOutstandingAmount = 0.00,
          feesTotal = 0.00,
          paymentsTotal = 0.00,
          remissionsTotal = 0.00;
        if (paymentGroup.fees) {
          this.isFeeRecordsExist = true;
          paymentGroup.fees.forEach(fee => {
            feesTotal = this.addCurrency(feesTotal, fee.calculated_amount);
            if (fee.calculated_amount === 0) {
              isFeeAmountZero = true
            }
          });

        }

        if (paymentGroup.payments) {
          paymentGroup.payments.forEach(payment => {
            if (payment.status.toUpperCase() === 'SUCCESS') {
              paymentsTotal = this.addCurrency(paymentsTotal, payment.amount);
            }
          });
        }

        if (paymentGroup.remissions) {
          paymentGroup.remissions.forEach(remission => {
            remissionsTotal = this.addCurrency(remissionsTotal, remission.hwf_amount);
          });
        }
        grpOutstandingAmount = (feesTotal - remissionsTotal) - paymentsTotal;
        if (grpOutstandingAmount < 0) {
          if (totalRefundAmount === 0) {
            totalRefundAmount = grpOutstandingAmount;
          } else {
            totalRefundAmount = this.addCurrency(totalRefundAmount, grpOutstandingAmount);
          }
        }
        else if (grpOutstandingAmount > 0 || (grpOutstandingAmount === 0 && isFeeAmountZero)) {
          this.isGrpOutstandingAmtPositive = true;
        }
      });
      return Number((totalRefundAmount * -1).toFixed(2));
    }
  }

  getGroupOutstandingAmount(paymentGroup: IPaymentGroup): number {
    return this.bulkScaningPaymentService.calculateOutStandingAmount(paymentGroup);
  }

  redirectToFeeSearchPage(event: any) {
    event.preventDefault();
    let url = this.isBulkScanEnable ? '&isBulkScanning=Enable' : '&isBulkScanning=Disable';
    url += this.isTurnOff ? '&isTurnOff=Enable' : '&isTurnOff=Disable';
    url += this.isStrategicFixEnable ? '&isStFixEnable=Enable' : '&isStFixEnable=Disable';
    url += `&caseType=${this.caseType}`;
    this.router.navigateByUrl(`/fee-search?selectedOption=${this.selectedOption}&ccdCaseNumber=${this.ccdCaseNumber}${url}`);
  }

  addRemission(fee: IFee) {
    if (this.chkForAddRemission(fee.code)) {
      this.feeId = fee;
      this.viewStatus = 'addremission';
      this.paymentViewService.getApportionPaymentDetails(this.payment.reference).subscribe(
        paymentGroup => {
          this.paymentGroup = paymentGroup;

          this.paymentGroup.payments = this.paymentGroup.payments.filter
            (paymentGroupObj => paymentGroupObj['reference'].includes(this.paymentLibComponent.paymentReference));
          this.payment = this.paymentGroup.payments[0];
          // const paymentAllocation = this.paymentGroup.payments[0].payment_allocation;
          // this.isStatusAllocated = paymentAllocation.length > 0 && paymentAllocation[0].allocation_status === 'Allocated' || paymentAllocation.length === 0;
        },
        (error: any) => this.errorMessage = error ? error.replace(/"/g, "") : ""
      );
    }
  }

  addRefundForRemission(payment: IPayment, remission: IRemission[], fees: any) {
    this.paymentViewService.getApportionPaymentDetails(payment.reference).subscribe(
      paymentGroup => {
        this.paymentGroup = paymentGroup;
        this.paymentGroup.payments = paymentGroup.payments.filter
          (paymentGroupObj => paymentGroupObj.reference === payment.reference);
        this.payment = this.paymentGroup.payments[0];
        this.remissions = remission;
        this.remissionFeeAmt = fees.filter(data => data.code === this.remissions['fee_code'])[0].net_amount;
        this.viewStatus = 'addrefundforremission';
        // const paymentAllocation = this.paymentGroup.payments[0].payment_allocation;
        // this.isStatusAllocated = paymentAllocation.length > 0 && paymentAllocation[0].allocation_status === 'Allocated' || paymentAllocation.length === 0;
      },
      (error: any) => this.errorMessage = error
    );
  }

  redirectToremissionPage(event: any) {
    event.preventDefault();
    this.paymentLibComponent.viewName = 'remission'
  }
  goToServiceRequestPage() {
    this.paymentLibComponent.viewName = 'case-transactions';
    this.paymentLibComponent.TAKEPAYMENT = false;
    this.paymentLibComponent.SERVICEREQUEST = 'true';
    this.paymentLibComponent.isFromServiceRequestPage = true;
    window.location.reload();
  }
  redirectToReportsPage(event: any) {
    event.preventDefault();
    this.router.navigateByUrl(`/reports?selectedOption=${this.selectedOption}&ccdCaseNumber=${this.ccdCaseNumber}`);
  }

  loadFeeSummaryPage(paymentGroup: IPaymentGroup) {
    this.paymentLibComponent.bspaymentdcn = null;
    this.paymentLibComponent.paymentGroupReference = paymentGroup.payment_group_reference;
    this.paymentLibComponent.isTurnOff = this.isTurnOff;
    this.paymentLibComponent.viewName = 'fee-summary';
  }

  goToPaymentViewComponent(paymentGroup: any) {
    this.paymentLibComponent.paymentMethod = paymentGroup.paymentMethod;
    this.paymentLibComponent.paymentGroupReference = paymentGroup.paymentGroupReference;
    this.paymentLibComponent.paymentReference = paymentGroup.paymentReference;
    this.paymentLibComponent.viewName = 'payment-view';
    this.paymentLibComponent.paymentGroup = this.paymentGroup
    this.paymentLibComponent.overPaymentAmount = this.overPaymentAmount;
  }

  goToPayementView(paymentGroupReference: string, paymentReference: string, paymentMethod: string) {
    this.goToPaymentViewComponent({ paymentGroupReference, paymentReference, paymentMethod });
  }

  selectedUnprocessedFeeEvent(unprocessedRecordId: string) {
    if (unprocessedRecordId) {
      if (this.isTurnOff) {
        this.isAddFeeBtnEnabled = false;
      }
      this.isUnprocessedRecordSelected = true;
    } else {
      if (this.isTurnOff) {
        this.isAddFeeBtnEnabled = true;
      }
      this.isUnprocessedRecordSelected = false;
    }
  }

  getUnprocessedFeeCount(unProcessedRecordCount: number) {
    this.unprocessedRecordCount = unProcessedRecordCount;
  }

  calculateAmountDue(fee: IFee) {

    if (fee.date_created) {
      return fee.amount_due !== undefined ? fee.amount_due : fee.net_amount;
    } else {
      return "0.00";
    }
  }

  confirmRemoveFee(fee: IFee) {
    this.isRemoveBtnDisabled = false;
    this.feeId = fee;
    this.viewStatus = 'feeRemovalConfirmation';
  }

  cancelRemoval() {
    this.viewStatus = 'main';
  }

  removeFee(fee: any) {
    this.isRemoveBtnDisabled = true;
    this.paymentViewService.deleteFeeFromPaymentGroup(fee).subscribe(
      (success: any) => {
        window.location.reload();
      },
      (error: any) => {
        this.errorMessage = error;
        this.isRemoveBtnDisabled = false;
      }
    );
  }

  isCheckAmountdueExist(amountDue: any) {
    return typeof amountDue === 'undefined';
  }

  issueRefund(payment: IPayment) {
    if (payment !== null && payment !== undefined) {
      if (this.chkIssueRefundBtnEnable(payment)) {
        this.viewStatus = 'issuerefund';
        this.payment = payment;
        this.paymentLibComponent.isFromServiceRequestPage = true;
        this.isRefundRemission = true;
      }
    }
  }

  chkForAddRemission(feeCode: string): boolean {
    if (this.chkForPBAPayment() && this.check4AllowedRoles2AccessRefund()) {
      if (this.orderDetail[0]['remissions'].length > 0) {
        for (const remission of this.orderDetail[0]['remissions']) {
          if (remission.fee_code === feeCode) {
            return false;
          }
        }
      }
      return true;
    } else {
      return false;
    }
  }

  chkForPBAPayment(): boolean {
    if (this.orderDetail !== null && this.orderDetail !== undefined) {
      this.orderDetail.forEach(orderDetail => {
        if (orderDetail.payments) {
          orderDetail.payments.forEach(payment => {
            if (payment.method.toLocaleLowerCase() === 'payment by account' && this.allowFurtherAccessAfter4Days(payment)) {
              this.isPBA = true;
            }
          });
        }
      });
      if (this.isPBA) {
        return true;
      } else {
        return false;
      }
    }
  }

  chkIssueRefundBtnEnable(payment: IPayment): boolean {
    if (payment !== null && payment !== undefined) {
      return payment.issue_refund && payment.refund_enable
    } else {
      return false;
    }
    // if (this.check4AllowedRoles2AccessRefund() && this.allowFurtherAccessAfter4Days(payment) &&
    //   payment.method === 'payment by account' && payment.status.toLocaleLowerCase() === 'success') {
    //   this.isIssueRefunfBtnEnable = true;
    // }
    // if (this.isIssueRefunfBtnEnable) {
    //   return true;
    // } else {
    //   return false;
    // };
  }

  chkIsRefundRemissionBtnEnable(): boolean {
    if (this.orderDetail !== null && this.orderDetail !== undefined) {
      this.paymentLibComponent.isFromServiceRequestPage = true;
      this.orderDetail.forEach(orderDetail => {
        if (orderDetail.payments) {
          orderDetail.payments.forEach(payment => {
            if (payment.method.toLocaleLowerCase() === 'payment by account' && payment.status.toLocaleLowerCase() === 'success' && this.allowFurtherAccessAfter4Days(payment)) {
              this.isRefundRemissionBtnEnable = true;
            }
          });
        }
      });
      if (this.isRefundRemissionBtnEnable) {
        return true;
      } else {
        return false;
      }
    }
  }

  check4AllowedRoles2AccessRefund = (): boolean => {
    return this.allowedRolesToAccessRefund.some(role =>
      this.LOGGEDINUSERROLES.indexOf(role) !== -1
    );
  };
  check4AllowedRoles2AccessPBApayment = (): boolean => {
    return this.isEligible4PBAPayment.some(role =>
      this.LOGGEDINUSERROLES.indexOf(role) !== -1
    );
  };

  allowFurtherAccessAfter4Days = (payment: IPayment): boolean => {
    if (payment !== null && payment !== undefined) {
      let tmp4DayAgo = new Date();
      tmp4DayAgo.setDate(tmp4DayAgo.getDate() - 4);
      return tmp4DayAgo >= new Date(payment.date_created);
    }
  };

  loadPBAAccountPage(orderRef: IPayment) {
    this.paymentLibComponent.pbaPayOrderRef = orderRef;
    this.paymentLibComponent.viewName = 'pba-payment';
  }

  setBspaymentdcn(dcn: string) {
    this.paymentLibComponent.bspaymentdcn = dcn;
  }

  setViewName(viewName: string) {
    this.paymentLibComponent.viewName = viewName;
  }

  setUnProcessedPaymentServiceId(serviceId: string) {
    this.paymentLibComponent.unProcessedPaymentServiceId = serviceId;
  }

  setPaymentGroupReference(paymentGroupRef: string) {
    this.paymentLibComponent.paymentGroupReference = paymentGroupRef;
  }

  private addCurrency(total: number, amount: number): number {
    return (this.toPence(total) + this.toPence(amount)) / 100;
  }

  private toPence(amount: number): number {
    return Math.round(Number(amount) * 100);
  }

  canUpdateServiceRequest(): void {
    this.hasActiveServiceRequest = this.paymentGroups.some(paymentGroup => {
      if (paymentGroup.service_request_status === 'Cancelled' || !paymentGroup.fees?.length) {
        return false;
      }

      const outstandingAmount = this.bulkScaningPaymentService.calculateOutStandingAmount(paymentGroup);

      if (!this.isTurnOff) {
        const hasNewFee = paymentGroup.fees.some(fee => !!fee.date_created);
        return hasNewFee && outstandingAmount > 0;
      }

      const hasZeroFee = paymentGroup.fees.some(fee => fee.calculated_amount === 0);
      return outstandingAmount > 0 || (outstandingAmount === 0 && hasZeroFee);
    });
  }
}
