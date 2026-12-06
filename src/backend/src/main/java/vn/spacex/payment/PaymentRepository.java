package vn.spacex.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Set;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // Collation của MySQL không phân biệt hoa thường nên "ft1" và "FT1" là một mã.
    boolean existsByMethodAndReference(PaymentMethod method, String reference);

    boolean existsByOrderIdAndNeedsRefundTrue(Long orderId);

    // Trong các đơn đã cho, đơn nào có tiền phải hoàn.
    @Query("select p.orderId from Payment p where p.needsRefund = true and p.orderId in :orderIds")
    Set<Long> findOrderIdsNeedingRefund(@Param("orderIds") Collection<Long> orderIds);
}
