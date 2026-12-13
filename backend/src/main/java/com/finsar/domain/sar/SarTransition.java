package com.finsar.domain.sar;

import com.finsar.domain.enums.SarStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "sar_transitions")
public class SarTransition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long sarReportId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SarStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SarStatus toStatus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SarAction action;

    @Column(nullable = false, length = 64)
    private String actor;

    @Column(length = 2000)
    private String comment;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public SarTransition() {
    }

    public SarTransition(Long sarReportId, SarStatus fromStatus, SarStatus toStatus,
                         SarAction action, String actor, String comment) {
        this.sarReportId = sarReportId;
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
        this.action = action;
        this.actor = actor;
        this.comment = comment;
    }

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getSarReportId() {
        return sarReportId;
    }

    public SarStatus getFromStatus() {
        return fromStatus;
    }

    public SarStatus getToStatus() {
        return toStatus;
    }

    public SarAction getAction() {
        return action;
    }

    public String getActor() {
        return actor;
    }

    public String getComment() {
        return comment;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
