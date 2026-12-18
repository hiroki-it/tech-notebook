---
title: 【IT技術の知見】Amazon VPC Lattice
description: Amazon VPC Latticeの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon VPC Lattice

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

Amazon EC2、Amazon ECS、Amazon EKS、AWS Lambda 間を接続する。

![vpc-lattice](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc-lattice.png)

> - [Amazon VPC Latticeが一般提供されたので試してみた - yuj1osm's tech blog](https://yuj1osm.hatenablog.com/entry/2023/04/16/170124)
> - [Amazon VPC Lattice が GA したので Lattice 経由で Lambda を呼んでみた #AWS - Qiita](https://qiita.com/k-sasaki-hisys-biz/items/28ba5762aa9544694021)
> - [しれっと登場したVPC Latticeって何者!? よく分からんから3行で頼む！ #AWS - Qiita](https://qiita.com/minorun365/items/7f73aa1fe1ef2ca0c2c7#%E3%82%BF%E3%83%BC%E3%82%B2%E3%83%83%E3%83%88%E3%82%B0%E3%83%AB%E3%83%BC%E3%83%97)

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon EC2 は、Amazon VPC Lattice を経由して AWS Lambda にリクエストを送信する。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
    end
    n2("Amazon VPC Lattice")
    n3("AWS Lambda")

    n1 <-->|サービスネットワークを経由してリクエストを送信する| n2
    n2 <-->|ターゲットグループへルーティングする| n3
```

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC Lattice モジュールを使用し、サービスネットワークとサービスを作成して、既存の VPC に関連付ける。

この例のリスナーは、リクエストに HTTP ステータスコード `404` を返す。

```terraform
module "vpc_lattice" {
  source  = "aws-ia/amazon-vpc-lattice-module/aws"
  version = "1.1.0"

  service_network = {
    name = "foo-service-network"
  }

  vpc_associations = {
    client = {
      vpc_id = "vpc-0123456789abcdef0"
    }
  }

  services = {
    example = {
      name = "foo-service"
      listeners = {
        http = {
          port                         = 80
          protocol                     = "HTTP"
          default_action_fixedresponse = { status_code = 404 }
        }
      }
    }
  }
}
```

> - [aws-ia/amazon-vpc-lattice-module/aws (1.1.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/amazon-vpc-lattice-module/aws/1.1.0)
