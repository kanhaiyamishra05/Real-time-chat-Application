package com.chatapp.dto;

import com.chatapp.model.RoomType;
import java.time.LocalDateTime;
import java.util.List;

public class ChatRoomDTO {
    private Long id;
    private String name;
    private String description;
    private RoomType type;
    private String avatarUrl;
    private List<UserDTO> members;
    private MessageDTO lastMessage;
    private int unreadCount;
    private LocalDateTime createdAt;

    public ChatRoomDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public RoomType getType() { return type; }
    public void setType(RoomType type) { this.type = type; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public List<UserDTO> getMembers() { return members; }
    public void setMembers(List<UserDTO> members) { this.members = members; }
    public MessageDTO getLastMessage() { return lastMessage; }
    public void setLastMessage(MessageDTO lastMessage) { this.lastMessage = lastMessage; }
    public int getUnreadCount() { return unreadCount; }
    public void setUnreadCount(int unreadCount) { this.unreadCount = unreadCount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
