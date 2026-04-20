package com.chatapp.service;

import com.chatapp.dto.ChatRoomDTO;
import com.chatapp.dto.MessageDTO;

import java.util.List;

public interface ChatService {
    List<ChatRoomDTO> getUserRooms(Long userId);
    ChatRoomDTO createGroupRoom(String name, String description, Long creatorId, List<Long> memberIds);
    ChatRoomDTO getOrCreatePrivateRoom(Long userId1, Long userId2);
    List<MessageDTO> getRoomMessages(Long roomId, int page, int size);
    MessageDTO saveMessage(Long roomId, Long senderId, String content, String type, String fileUrl, String fileName);
    void markAsRead(Long messageId, Long userId);
    ChatRoomDTO addMember(Long roomId, Long userId);
}
