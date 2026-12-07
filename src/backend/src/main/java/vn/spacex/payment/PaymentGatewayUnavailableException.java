package vn.spacex.payment;

public class PaymentGatewayUnavailableException extends RuntimeException {

    public PaymentGatewayUnavailableException() {
        super("Cổng thanh toán trực tuyến chưa được bật");
    }
}
