package com.chatapp.dto;

import com.chatapp.model.MessageType;
import java.time.LocalDateTime;
import java.util.List;

public class MessageDTO {
    private Long id;
    private Long roomId;
    private UserDTO sender;
    private String content;
    private MessageType type;
    private String fileUrl;
    private String fileName;
    private List<Long> readByIds;
    private Boolean deleted;
    private LocalDateTime createdAt;

    public MessageDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }
    public UserDTO getSender() { return sender; }
    public void setSender(UserDTO sender) { this.sender = sender; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public MessageType getType() { return type; }
    public void setType(MessageType type) { this.type = type; }
    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public List<Long> getReadByIds() { return readByIds; }
    public void setReadByIds(List<Long> readByIds) { this.readByIds = readByIds; }
    public Boolean getDeleted() { return deleted; }
    public void setDeleted(Boolean deleted) { this.deleted = deleted; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
