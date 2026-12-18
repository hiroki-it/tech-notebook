---
title: 【IT技術の知見】Virtual Private Gateway
description: Virtual Private Gatewayの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Virtual Private Gateway

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

仮想プライベートゲートウェイと、指定した相手のネットワークの機器の間に、IPsec トンネルを常時張っておく。

リクエストを受信するときは、相手からの通信を、トンネル経由で VPC 内の internal NLB や internal ALBで受ける。

リクエストを送信するときは、private NAT Gateway で送信元を専用アドレスに変えてから、トンネル経由で送る。

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Virtual Private Gateway は Amazon VPC にアタッチされ、AWS Site-to-Site VPN の接続を受け付ける。

外部サーバーは、接続先ネットワークの VPN ゲートウェイを経由して Amazon EC2 と通信する。

```mermaid
flowchart LR
    n0("外部サーバー")
    n1("AWS Virtual Private Gateway")
    subgraph vpc["Amazon VPC"]
        n2("Amazon EC2")
    end

    n0 <-->|VPN ゲートウェイを経由し AWS Site-to-Site VPN で接続する| n1
    n1 <-->|VPC にアタッチして VPN 通信を転送する| n2
```

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC モジュールで VPC を作成し、AWS プロバイダーのリソースで Virtual Private Gateway をアタッチする。

```terraform
module "vpc" {
  source  = "aws-ia/vpc/aws"
  version = "4.9.0"

  name       = "foo-vpc"
  cidr_block = "10.0.0.0/16"
  az_count   = 2

  subnets = {
    private = {
      netmask = 24
    }
  }
}

resource "aws_vpn_gateway" "main" {
  vpc_id = module.vpc.vpc_attributes.id

  tags = {
    Name = "foo-vpn-gateway"
  }
}
```

> - [aws-ia/vpc/aws (4.9.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/vpc/aws/4.9.0)
> - [aws_vpn_gateway - Terraform Registry](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/vpn_gateway)
