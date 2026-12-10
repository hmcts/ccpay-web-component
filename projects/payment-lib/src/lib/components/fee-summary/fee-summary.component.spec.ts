import { TestBed, ComponentFixture } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FeeSummaryComponent } from './fee-summary.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { PaymentViewService } from '../../services/payment-view/payment-view.service';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { BulkScaningPaymentService} from "../../services/bulk-scaning-payment/bulk-scaning-payment.service";
import { NEVER, of, throwError } from 'rxjs';

describe('Fee Summary component', () => {
  let component: FeeSummaryComponent,
  fixture: ComponentFixture<FeeSummaryComponent>,
  paymentViewService: jasmine.SpyObj<PaymentViewService>,
  bulkScaningPaymentService: jasmine.SpyObj<BulkScaningPaymentService>,
  router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    const paymentLibComponentStub = () => ({ viewName: {} });
    paymentViewService = jasmine.createSpyObj('PaymentViewService', ['getPaymentGroupDetails', 'postTelephonyPaymentToPayHub']);
    bulkScaningPaymentService = jasmine.createSpyObj('BulkScaningPaymentService', ['calculateOutStandingAmount']);
    router = jasmine.createSpyObj('Router', ['navigate', 'navigateByUrl']);

    TestBed.configureTestingModule({
    declarations: [FeeSummaryComponent],
    schemas: [NO_ERRORS_SCHEMA],
    imports: [CommonModule,
        RouterModule],
    providers: [
        { provide: Router, useValue: router },
        { provide: 'PAYMENT_LIB', useFactory: paymentLibComponentStub },
        { provide: BulkScaningPaymentService, useValue: bulkScaningPaymentService },
        { provide: PaymentViewService, useValue: paymentViewService },
        provideHttpClient(withInterceptorsFromDi())
    ]
});

    fixture = TestBed.createComponent(FeeSummaryComponent);
    component = fixture.componentInstance;
    component.paymentGroupRef = 'payment-group-reference';
    component.ccdCaseNumber = '1234567890123456';
    component.caseType = 'divorce';
  });

  it('Should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not create a telephony payment when the outstanding amount is zero', () => {
    const paymentGroup = {} as any;
    paymentViewService.getPaymentGroupDetails.and.returnValue(of(paymentGroup));
    bulkScaningPaymentService.calculateOutStandingAmount.and.returnValue(0);

    component.takePayment();

    expect(bulkScaningPaymentService.calculateOutStandingAmount).toHaveBeenCalledWith(paymentGroup);
    expect(paymentViewService.postTelephonyPaymentToPayHub).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('A payment has already been taken.');
    expect(component.isConfirmationBtnDisabled).toBeTrue();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('should use the recalculated outstanding amount when creating a telephony payment', () => {
    const paymentGroup = {} as any;
    paymentViewService.getPaymentGroupDetails.and.returnValue(of(paymentGroup));
    bulkScaningPaymentService.calculateOutStandingAmount.and.returnValue(50);
    paymentViewService.postTelephonyPaymentToPayHub.and.returnValue(NEVER);

    component.outStandingAmount = 100;
    component.takePayment();

    expect(paymentViewService.postTelephonyPaymentToPayHub).toHaveBeenCalled();
    const [request, paymentGroupRef] = paymentViewService.postTelephonyPaymentToPayHub.calls.mostRecent().args;
    expect(request.amount).toBe(50);
    expect(paymentGroupRef).toBe(component.paymentGroupRef);
    expect(component.outStandingAmount).toBe(50);
    expect(component.isConfirmationBtnDisabled).toBeTrue();
  });

  it('should not create a telephony payment when refreshing the payment group fails', () => {
    paymentViewService.getPaymentGroupDetails.and.returnValue(throwError('refresh failed'));

    component.takePayment();

    expect(paymentViewService.postTelephonyPaymentToPayHub).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('refresh failed');
    expect(component.isConfirmationBtnDisabled).toBeFalse();
  });

});
