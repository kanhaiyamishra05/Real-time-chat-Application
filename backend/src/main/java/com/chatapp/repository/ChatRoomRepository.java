package com.chatapp.repository;

import com.chatapp.model.ChatRoom;
import com.chatapp.model.RoomType;
import com.chatapp.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {

    List<ChatRoom> findByMembersContaining(User user);

    @Query("SELECT r FROM ChatRoom r WHERE r.type = 'PRIVATE' AND :u1 MEMBER OF r.members AND :u2 MEMBER OF r.members")
    Optional<ChatRoom> findPrivateRoomBetween(@Param("u1") User u1, @Param("u2") User u2);
}
