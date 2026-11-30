package vn.spacex.course;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findAllByOrderBySortOrderAscIdAsc();

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    @Query("select c.categoryId as categoryId, count(c) as total from Course c group by c.categoryId")
    List<CategoryCourseCount> countCoursesByCategory();

    @Query("select count(c) from Course c where c.categoryId = :id")
    long countCourses(@Param("id") Long id);
}
